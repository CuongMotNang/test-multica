import { randomBytes } from "crypto";
import {
  OrderStatus,
  QuoteStatus,
  type AccountType,
  type Prisma,
  type ServiceType,
  type TripType,
} from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { canAdminTransition, canCreatorTransition, isTerminal } from "./orders.state";
import type { CreateOrderInput, ManualPriceInput, TransitionInput } from "./orders.schema";
import { quoteFromDb, parseConfig, loadPriceConfig } from "../pricing/pricing.service";
import { createThuHoIfNeeded, grantCommissionOnCompleted } from "../finance/finance.service";

// ---------------------------------------------------------------------------
// Booking & Trip service.
// ---------------------------------------------------------------------------

function genOrderCode(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `XE-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Đặt trước tối đa advance_booking_days (PriceConfig, mặc định 7). */
async function advanceBookingDays(): Promise<number> {
  const raw = await loadPriceConfig();
  return parseConfig(raw).advanceBookingDays;
}

function assertSchedule(input: CreateOrderInput, maxAdvanceDays: number) {
  if (input.pickupSoonMin) return; // đón sớm 0-15/30 phút — không giới hạn đặt trước
  if (!input.scheduledAt) {
    throw new AppError(400, "SCHEDULE_REQUIRED", "Cần chọn thời gian đón (scheduledAt) hoặc đón sớm (pickupSoonMin)");
  }
  const at = new Date(input.scheduledAt);
  if (Number.isNaN(at.getTime())) throw new AppError(400, "BAD_SCHEDULED_AT", "scheduledAt không hợp lệ");
  const now = new Date();
  const max = new Date(now.getTime() + maxAdvanceDays * 24 * 60 * 60 * 1000);
  if (at.getTime() < now.getTime() - 5 * 60 * 1000) {
    throw new AppError(400, "PAST_SCHEDULE", "Không được chọn thời gian trong quá khứ");
  }
  if (at.getTime() > max.getTime()) {
    throw new AppError(400, "ADVANCE_LIMIT", `Chỉ đặt trước tối đa ${maxAdvanceDays} ngày`);
  }
}

export async function createOrder(accountId: string, input: CreateOrderInput) {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) throw new AppError(404, "NOT_FOUND", "Không tìm thấy tài khoản");

  const maxAdvance = await advanceBookingDays();
  assertSchedule(input, maxAdvance);

  // Thu hộ chỉ dành cho CTV Việt Nam (§10).
  if ((input.thuHoAmount ?? 0) > 0 && account.accountType !== "CTV") {
    throw new AppError(403, "THUHO_FORBIDDEN", "Thu hộ chỉ áp dụng cho tài khoản CTV");
  }

  // Tự động tính giá/báo giá theo cấu hình (ROUTE → KM → MANUAL).
  const first = input.destinations[0];
  const last = input.destinations[input.destinations.length - 1];
  const quote = await quoteFromDb({
    service: input.service,
    tripType: input.tripType,
    vehicleType: input.vehicleType,
    waitHours: input.waitHours,
    fromLabel: first.address,
    toLabel: last.address,
    fromPlaceId: first.placeId ?? null,
    toPlaceId: last.placeId ?? null,
    distanceKm: input.distanceKm ?? null,
    durationMin: input.durationMin ?? null,
    extraFee: 0,
  });

  const destinations: Prisma.DestinationCreateManyOrderInput[] = input.destinations.map((d, i) => ({
    seq: i,
    address: d.address,
    placeId: d.placeId ?? null,
    lat: d.lat ?? null,
    lng: d.lng ?? null,
    isAirport: d.isAirport,
  }));

  const sourceApp: AccountType = account.accountType === "CUSTOMER_ZH" ? "CUSTOMER_ZH" : "CTV";

  const order = await prisma.order.create({
    data: {
      code: genOrderCode(),
      createdByAccountId: account.id,
      sourceApp,
      langOfOrder: input.langOfOrder ?? account.preferredLang,
      service: input.service,
      tripType: input.tripType,
      vehicleType: input.vehicleType,
      customerType: input.customerType,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      pickupSoonMin: input.pickupSoonMin ?? null,
      waitHours: input.waitHours ?? null,
      passengerName: input.passengerName ?? null,
      passengerPhone: input.passengerPhone ?? null,
      pickupNote: input.pickupNote ?? null,
      flightCode: input.flightCode ?? null,
      note: input.note ?? null,
      status: OrderStatus.PENDING,
      quoteStatus: quote.quoteStatus,
      priceTransport: quote.priceTransport,
      waitingFee: quote.waitingFee,
      extraFee: 0,
      thuHoAmount: input.thuHoAmount ?? 0,
      totalAmount: quote.totalAmount,
      destinations: { create: destinations },
      route:
        input.distanceKm != null
          ? {
              create: {
                distanceKm: input.distanceKm,
                durationMin: input.durationMin ?? null,
                polyline: input.polyline ?? null,
              },
            }
          : undefined,
      pricingSnapshot:
        quote.source !== "MANUAL"
          ? {
              create: {
                source: quote.source,
                breakdown: quote.breakdown as Prisma.InputJsonValue,
                roundedTo: quote.roundedTo,
              },
            }
          : undefined,
      statusHistory: {
        create: {
          status: OrderStatus.PENDING,
          note: "Đơn mới",
          changedByAccountId: account.id,
        },
      },
    },
    include: detailInclude,
  });

  // Thu hộ CTV (§10): tạo khoản thu hộ khi đơn có thuHoAmount > 0.
  await createThuHoIfNeeded(order);

  return order;
}

export const detailInclude = {
  destinations: { orderBy: { seq: "asc" as const } },
  route: true,
  pricingSnapshot: true,
  statusHistory: { orderBy: { createdAt: "asc" as const } },
  driver: { include: { vehicles: true } },
  thuHo: true,
} satisfies Prisma.OrderInclude;

type AccountRole = "CTV" | "CUSTOMER_ZH" | "ADMIN" | "SUPER_ADMIN";

export async function listOrders(actor: { id: string; accountType: AccountRole }, q: { status?: string; service?: string; limit?: number }) {
  const isAdmin = actor.accountType === "ADMIN" || actor.accountType === "SUPER_ADMIN";
  const where: Prisma.OrderWhereInput = {
    ...(isAdmin ? {} : { createdByAccountId: actor.id }),
    ...(q.status ? { status: q.status as OrderStatus } : {}),
    ...(q.service ? { service: q.service as ServiceType } : {}),
  };
  const limit = Math.min(Math.max(q.limit ?? 50, 1), 200);
  return prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { destinations: { orderBy: { seq: "asc" } } },
  });
}

export async function getOrderDetail(actor: { id: string; accountType: AccountRole }, orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: detailInclude });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  const isAdmin = actor.accountType === "ADMIN" || actor.accountType === "SUPER_ADMIN";
  if (!isAdmin && order.createdByAccountId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Không có quyền xem đơn này");
  }
  return order;
}

/** Chuyển trạng thái đơn theo máy trạng thái; ghi OrderStatusHistory. */
export async function transitionOrder(
  actor: { id: string; accountType: AccountRole },
  orderId: string,
  input: TransitionInput,
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");

  const isAdmin = actor.accountType === "ADMIN" || actor.accountType === "SUPER_ADMIN";
  const isCreator = order.createdByAccountId === actor.id;

  if (isTerminal(order.status)) {
    throw new AppError(409, "TERMINAL_STATE", `Đơn ở trạng thái ${order.status}, không thể chuyển tiếp`);
  }
  if (input.toStatus === order.status) {
    throw new AppError(409, "SAME_STATUS", "Đơn đã ở trạng thái này");
  }

  const allowed = isAdmin
    ? canAdminTransition(order.status, input.toStatus)
    : isCreator && canCreatorTransition(order.status, input.toStatus);
  if (!allowed) {
    throw new AppError(
      409,
      "INVALID_TRANSITION",
      `Không thể chuyển ${order.status} → ${input.toStatus}`,
    );
  }

  if (input.toStatus === "CANCELLED" && !input.note) {
    throw new AppError(400, "CANCEL_REASON_REQUIRED", "Hủy đơn phải kèm lý do (note)");
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: input.toStatus,
      statusHistory: {
        create: {
          status: input.toStatus,
          note: input.note ?? null,
          changedByAccountId: actor.id,
        },
      },
    },
    include: detailInclude,
  });

  // Hủy đơn → thu hộ không còn hiệu lực (§12.4).
  if (input.toStatus === "CANCELLED") {
    await prisma.thuHo.updateMany({
      where: { orderId, status: { not: "CANCELLED" } },
      data: { status: "CANCELLED" },
    });
  }

  // Hoàn thành đơn → ghi hoa hồng CTV + cộng ví (§14) — idempotent.
  if (input.toStatus === "COMPLETED") {
    await grantCommissionOnCompleted(orderId);
  }

  return updated;
}

/** Báo giá thủ công (Admin) — WAITING_QUOTE → QUOTED, nguồn MANUAL (§9.6). */
export async function manualPriceOrder(actor: { id: string; accountType: AccountRole }, orderId: string, input: ManualPriceInput) {
  if (actor.accountType !== "ADMIN" && actor.accountType !== "SUPER_ADMIN") {
    throw new AppError(403, "FORBIDDEN", "Chỉ Admin mới báo giá thủ công");
  }
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new AppError(404, "NOT_FOUND", "Không tìm thấy đơn");
  if (isTerminal(order.status)) {
    throw new AppError(409, "TERMINAL_STATE", "Không thể báo giá cho đơn đã hoàn thành/hủy");
  }

  const cfgRaw = await loadPriceConfig();
  const roundedTo = parseConfig(cfgRaw).roundingUnit;
  const totalAmount = input.priceTransport + input.waitingFee + input.extraFee;
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      quoteStatus: QuoteStatus.QUOTED,
      priceTransport: input.priceTransport,
      waitingFee: input.waitingFee,
      extraFee: input.extraFee,
      totalAmount,
      pricingSnapshot: {
        upsert: {
          create: {
            source: "MANUAL",
            breakdown: {
              priceTransport: input.priceTransport,
              waitingFee: input.waitingFee,
              extraFee: input.extraFee,
              note: input.note ?? null,
              quotedBy: actor.id,
            } as Prisma.InputJsonValue,
            roundedTo,
          },
          update: {
            source: "MANUAL",
            breakdown: {
              priceTransport: input.priceTransport,
              waitingFee: input.waitingFee,
              extraFee: input.extraFee,
              note: input.note ?? null,
              quotedBy: actor.id,
            } as Prisma.InputJsonValue,
            roundedTo,
          },
        },
      },
    },
    include: detailInclude,
  });
  return updated;
}
