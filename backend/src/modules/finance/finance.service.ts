import {
  ThuHoStatus,
  WalletDirection,
  WithdrawalStatus,
  type AccountType,
  type Order,
  type Prisma,
} from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { loadPriceConfig } from "../pricing/pricing.service";
import { canThuHoTransition, isThuHoTerminal, availableWalletBalance, canWithdraw } from "./finance.state";
import type { CreateWithdrawalInput, InvoiceRequestInput, ThuHoTransitionInput } from "./finance.schema";

// ---------------------------------------------------------------------------
// Finance & Thu Hộ services.
// Thu hộ: chuỗi 7 trạng thái §16.8, admin ghi nhận từng bước.
// Ví & hoa hồng: ghi khi admin hoàn thành đơn (rate từ PriceConfig, mặc định 10%).
// Rút tiền QR: PENDING → PAID | REJECTED (PAID ghi WalletTx OUT).
// Hóa đơn/VAT: InvoiceRequest gắn vào đơn (khách hóa đơn §11).
// ---------------------------------------------------------------------------

type Actor = { id: string; accountType: AccountType };

function isAdmin(a: Actor): boolean {
  return a.accountType === "ADMIN" || a.accountType === "SUPER_ADMIN";
}

/** Đơn vị hoa hồng: basis points từ PriceConfig (§25) — không hardcode. */
export function getCommissionRateBps(raw: Record<string, unknown>): number {
  const v = raw.commission_rate_bps;
  return typeof v === "number" && v >= 0 ? v : 1000; // mặc định 10%
}

export async function commissionRateBps(): Promise<number> {
  return getCommissionRateBps(await loadPriceConfig());
}

// ---------------------------------------------------------------------------
// THU HỘ (§10, §16.8)
// ---------------------------------------------------------------------------

export async function getThuHoByOrder(actor: Actor, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, createdByAccountId: true, thuHo: true },
  });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  if (!isAdmin(actor) && order.createdByAccountId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Không có quyền xem thu hộ của đơn này");
  }
  if (!order.thuHo) {
    throw new AppError(404, "NO_THUHO", "Đơn này không có khoản thu hộ");
  }
  return order.thuHo;
}

export async function listThuHo(actor: Actor, q: { status?: string; limit?: number }) {
  const isAdm = isAdmin(actor);
  const where: Prisma.ThuHoWhereInput = {
    ...(q.status ? { status: q.status as ThuHoStatus } : {}),
    ...(!isAdm ? { order: { createdByAccountId: actor.id } } : {}),
  };
  const limit = Math.min(Math.max(q.limit ?? 50, 1), 200);
  return prisma.thuHo.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: { order: { select: { code: true, status: true, createdByAccountId: true } } },
  });
}

/** Admin ghi nhận bước thu hộ theo máy trạng thái §16.8. */
export async function transitionThuHo(actor: Actor, orderId: string, input: ThuHoTransitionInput) {
  if (!isAdmin(actor)) throw new AppError(403, "FORBIDDEN", "Chỉ Admin mới cập nhật thu hộ");

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { thuHo: true },
  });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  const thuHo = order.thuHo;
  if (!thuHo) throw new AppError(404, "NO_THUHO", "Đơn này không có khoản thu hộ");

  if (isThuHoTerminal(thuHo.status)) {
    throw new AppError(409, "TERMINAL_STATE", `Thu hộ ở trạng thái ${thuHo.status}, không thể chuyển tiếp`);
  }
  if (input.toStatus === thuHo.status) {
    throw new AppError(409, "SAME_STATUS", "Thu hộ đã ở trạng thái này");
  }
  if (!canThuHoTransition(thuHo.status, input.toStatus)) {
    throw new AppError(409, "INVALID_TRANSITION", `Không thể chuyển ${thuHo.status} → ${input.toStatus}`);
  }

  // Ghi nhận thu một phần/đủ: amountCollected ≤ amountDue.
  let amountCollected = thuHo.amountCollected;
  if (input.amountCollected != null) {
    if (input.amountCollected > thuHo.amountDue) {
      throw new AppError(400, "AMOUNT_EXCEEDS", "amountCollected không được vượt amountDue");
    }
    amountCollected = input.amountCollected;
  }
  if ((input.toStatus === "DRIVER_COLLECTED" || input.toStatus === "PARTIALLY_COLLECTED") && amountCollected <= 0) {
    throw new AppError(400, "AMOUNT_REQUIRED", "Cần amountCollected > 0 khi ghi nhận đã thu");
  }

  const updated = await prisma.thuHo.update({
    where: { id: thuHo.id },
    data: {
      status: input.toStatus,
      amountCollected,
      confirmedAt: input.toStatus === "CTV_PAID" ? new Date() : thuHo.confirmedAt,
      reconciledById: input.toStatus === "PENDING_RECONCILIATION" ? actor.id : thuHo.reconciledById,
      paidCtvAt: input.toStatus === "CTV_PAID" ? new Date() : thuHo.paidCtvAt,
    },
  });
  return updated;
}

/** Khởi tạo ThuHo khi tạo đơn có thu hộ (gọi từ orders.service). */
export async function createThuHoIfNeeded(order: { id: string; thuHoAmount: number }) {
  if (order.thuHoAmount <= 0) return null;
  return prisma.thuHo.create({
    data: { orderId: order.id, amountDue: order.thuHoAmount },
  });
}

// ---------------------------------------------------------------------------
// HOA HỒNG & VÍ (§14) — ghi khi admin hoàn thành đơn.
// ---------------------------------------------------------------------------

/** Hoa hồng CTV khi đơn hoàn thành: base = giá chuyến + phí chờ (§14). */
export async function grantCommissionOnCompleted(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, createdByAccountId: true, priceTransport: true, waitingFee: true, extraFee: true, commission: true, createdBy: { select: { accountType: true } } },
  });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  if (order.commission) return order.commission; // idempotent — chỉ ghi 1 lần
  if (order.createdBy.accountType !== "CTV") return null; // chỉ CTV có hoa hồng

  const raw = await loadPriceConfig();
  const rateBps = getCommissionRateBps(raw);
  const onExtra = raw.commission_on_extra_fee === true;
  const baseAmount = order.priceTransport + order.waitingFee + (onExtra ? order.extraFee : 0);
  const amount = Math.round((baseAmount * rateBps) / 10000);

  return prisma.$transaction(async (tx) => {
    const commission = await tx.commission.create({
      data: {
        orderId: order.id,
        accountId: order.createdByAccountId,
        baseAmount,
        rateBps,
        amount,
      },
    });
    await tx.walletTx.create({
      data: {
        accountId: order.createdByAccountId,
        direction: WalletDirection.IN,
        label: `Hoa hồng đơn ${order.id}`,
        amount,
        refOrderId: order.id,
      },
    });
    return commission;
  });
}

// ---------------------------------------------------------------------------
// VÍ — số dư & lịch sử
// ---------------------------------------------------------------------------

/** Số dư khả dụng = Σ IN − Σ OUT − Σ withdrawal PENDING (đã đặt mà chưa duyệt). */
async function sumWallet(tx: Prisma.TransactionClient, accountId: string) {
  const [txs, pending] = await Promise.all([
    tx.walletTx.findMany({ where: { accountId } }),
    tx.withdrawal.aggregate({
      where: { accountId, status: WithdrawalStatus.PENDING },
      _sum: { amount: true },
    }),
  ]);
  const totalIn = txs.filter((t) => t.direction === "IN").reduce((s, t) => s + t.amount, 0);
  const totalOut = txs.filter((t) => t.direction === "OUT").reduce((s, t) => s + t.amount, 0);
  const pendingSum = pending._sum.amount ?? 0;
  return { totalIn, totalOut, pending: pendingSum, available: availableWalletBalance(totalIn, totalOut, pendingSum) };
}

/** Khoá dòng Account (FOR UPDATE) — nối tiếp mọi giao dịch ví của 1 tài khoản. */
async function lockAccountRow(tx: Prisma.TransactionClient, accountId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Account" WHERE id = ${accountId} FOR UPDATE`;
  if (rows.length === 0) throw new AppError(404, "NOT_FOUND", "Không tìm thấy tài khoản");
}

export async function getWallet(actor: Actor) {
  const s = await sumWallet(prisma, actor.id);
  return { accountId: actor.id, balance: s.available, totalIn: s.totalIn, totalOut: s.totalOut, pending: s.pending };
}

export async function listWalletTxs(actor: Actor, q: { limit?: number }) {
  const limit = Math.min(Math.max(q.limit ?? 50, 1), 200);
  return prisma.walletTx.findMany({
    where: { accountId: actor.id },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

// ---------------------------------------------------------------------------
// RÚT TIỀN QR (§15) — PENDING → PAID | REJECTED
// ---------------------------------------------------------------------------

export async function createWithdrawal(actor: Actor, input: CreateWithdrawalInput) {
  if (actor.accountType !== "CTV") {
    throw new AppError(403, "FORBIDDEN", "Chỉ CTV mới rút tiền từ ví");
  }
  return prisma.$transaction(async (tx) => {
    await lockAccountRow(tx, actor.id);
    const s = await sumWallet(tx, actor.id);
    if (!canWithdraw(s.available, input.amount)) {
      throw new AppError(400, "INSUFFICIENT_BALANCE", `Số dư khả dụng ${s.available}, không đủ ${input.amount}`);
    }
    return tx.withdrawal.create({
      data: {
        accountId: actor.id,
        amount: input.amount,
        bank: input.bank ?? null,
        accNo: input.accNo ?? null,
        holder: input.holder ?? null,
        qrUrl: input.qrUrl ?? null,
        note: input.note ?? null,
        status: WithdrawalStatus.PENDING,
      },
    });
  });
}

export async function listWithdrawals(actor: Actor, q: { status?: string; limit?: number }) {
  const isAdm = isAdmin(actor);
  const where: Prisma.WithdrawalWhereInput = {
    ...(q.status ? { status: q.status as WithdrawalStatus } : {}),
    ...(!isAdm ? { accountId: actor.id } : {}),
  };
  const limit = Math.min(Math.max(q.limit ?? 50, 1), 200);
  return prisma.withdrawal.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function resolveWithdrawal(actor: Actor, withdrawalId: string, toStatus: "PAID" | "REJECTED", note?: string | null) {
  if (!isAdmin(actor)) throw new AppError(403, "FORBIDDEN", "Chỉ Admin mới duyệt rút tiền");

  return prisma.$transaction(async (tx) => {
    const w = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!w) throw new AppError(404, "NOT_FOUND", "Không tìm thấy yêu cầu rút tiền");
    if (w.status !== WithdrawalStatus.PENDING) {
      throw new AppError(409, "NOT_PENDING", `Yêu cầu đang ở ${w.status}, không thể duyệt`);
    }
    // Khoá tài khoản trước khi duyệt — chống đua: 2 PAID đồng thời không thể vượt số dư.
    await lockAccountRow(tx, w.accountId);

    const updated = await tx.withdrawal.update({
      where: { id: withdrawalId },
      data: { status: toStatus, note: note ?? w.note },
    });
    if (toStatus === "PAID") {
      // Kiểm lại số dư trong cùng transaction trước khi ghi WalletTx OUT — ví không âm.
      const s = await sumWallet(tx, w.accountId);
      if (!canWithdraw(s.available, w.amount)) {
        throw new AppError(409, "INSUFFICIENT_BALANCE", `Số dư khả dụng ${s.available}, không đủ ${w.amount} — từ chối rút`);
      }
      await tx.walletTx.create({
        data: {
          accountId: w.accountId,
          direction: WalletDirection.OUT,
          label: `Rút tiền QR ${withdrawalId}`,
          amount: w.amount,
        },
      });
    }
    return updated;
  });
}

// ---------------------------------------------------------------------------
// HÓA ĐƠN / VAT (§11) — InvoiceRequest gắn vào đơn khách hóa đơn.
// ---------------------------------------------------------------------------

export async function setInvoiceRequest(actor: Actor, orderId: string, input: InvoiceRequestInput) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, createdByAccountId: true, customerType: true },
  });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  if (!isAdmin(actor) && order.createdByAccountId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Không có quyền gắn hóa đơn vào đơn này");
  }

  return prisma.invoiceRequest.upsert({
    where: { orderId },
    create: {
      orderId,
      taxName: input.taxName ?? null,
      taxCode: input.taxCode ?? null,
      address: input.address ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      note: input.note ?? null,
    },
    update: {
      taxName: input.taxName ?? null,
      taxCode: input.taxCode ?? null,
      address: input.address ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      note: input.note ?? null,
    },
  });
}

export async function getInvoiceRequest(actor: Actor, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, createdByAccountId: true },
  });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  if (!isAdmin(actor) && order.createdByAccountId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Không có quyền xem hóa đơn của đơn này");
  }
  const inv = await prisma.invoiceRequest.findUnique({ where: { orderId } });
  if (!inv) throw new AppError(404, "NO_INVOICE", "Đơn chưa có yêu cầu hóa đơn");
  return inv;
}

// Re-export để orders.service dùng mà không tạo vòng import schema.
export type { ThuHoTransitionInput as ThuHoTransitionInputT, CreateWithdrawalInput as CreateWithdrawalInputT };