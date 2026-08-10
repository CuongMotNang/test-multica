import { Router, type Response } from "express";
import { ZodError } from "zod";
import {
  createWithdrawalSchema,
  invoiceRequestSchema,
  resolveWithdrawalSchema,
  thuHoTransitionSchema,
} from "./finance.schema";
import * as finance from "./finance.service";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../lib/errors";

export const financeRouter = Router();

financeRouter.use(requireAuth);

function actor(req: import("express").Request) {
  return { id: req.auth!.sub, accountType: req.auth!.accountType };
}

// ------------------------- THU HỘ (§10, §16.8) -------------------------

/** GET /api/finance/thuho — danh sách thu hộ (Admin: tất cả; CTV: đơn của mình). */
financeRouter.get("/thuho", async (req, res) => {
  try {
    const { status, limit } = req.query as { status?: string; limit?: string };
    const items = await finance.listThuHo(actor(req), { status, limit: limit ? Number(limit) : undefined });
    return res.json({ thuHo: items });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/finance/thuho/:orderId — chi tiết khoản thu hộ của đơn. */
financeRouter.get("/thuho/:orderId", async (req, res) => {
  try {
    const item = await finance.getThuHoByOrder(actor(req), req.params.orderId);
    return res.json({ thuHo: item });
  } catch (err) {
    return handleError(err, res);
  }
});

/** POST /api/finance/thuho/:orderId/status — Admin ghi nhận bước thu hộ (7 trạng thái). */
financeRouter.post("/thuho/:orderId/status", async (req, res) => {
  try {
    const input = thuHoTransitionSchema.parse(req.body);
    const item = await finance.transitionThuHo(actor(req), req.params.orderId, input);
    return res.json({ thuHo: item });
  } catch (err) {
    return handleError(err, res);
  }
});

// ------------------------- VÍ & HOA HỒNG (§14) -------------------------

/** GET /api/finance/wallet — số dư ví CTV (IN - OUT). */
financeRouter.get("/wallet", async (req, res) => {
  try {
    const wallet = await finance.getWallet(actor(req));
    return res.json({ wallet });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/finance/wallet/txs — lịch sử giao dịch ví. */
financeRouter.get("/wallet/txs", async (req, res) => {
  try {
    const { limit } = req.query as { limit?: string };
    const txs = await finance.listWalletTxs(actor(req), { limit: limit ? Number(limit) : undefined });
    return res.json({ txs });
  } catch (err) {
    return handleError(err, res);
  }
});

// ------------------------- RÚT TIỀN QR (§15) -------------------------

/** POST /api/finance/withdrawals — CTV tạo yêu cầu rút tiền từ ví (QR). */
financeRouter.post("/withdrawals", async (req, res) => {
  try {
    const input = createWithdrawalSchema.parse(req.body);
    const item = await finance.createWithdrawal(actor(req), input);
    return res.status(201).json({ withdrawal: item });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/finance/withdrawals — danh sách rút tiền (Admin: tất cả; CTV: của mình). */
financeRouter.get("/withdrawals", async (req, res) => {
  try {
    const { status, limit } = req.query as { status?: string; limit?: string };
    const items = await finance.listWithdrawals(actor(req), { status, limit: limit ? Number(limit) : undefined });
    return res.json({ withdrawals: items });
  } catch (err) {
    return handleError(err, res);
  }
});

/** POST /api/finance/withdrawals/:id/pay — Admin duyệt → PAID (ghi WalletTx OUT). */
financeRouter.post("/withdrawals/:id/pay", async (req, res) => {
  try {
    const input = resolveWithdrawalSchema.parse(req.body ?? {});
    const item = await finance.resolveWithdrawal(actor(req), req.params.id, "PAID", input.note);
    return res.json({ withdrawal: item });
  } catch (err) {
    return handleError(err, res);
  }
});

/** POST /api/finance/withdrawals/:id/reject — Admin từ chối → REJECTED. */
financeRouter.post("/withdrawals/:id/reject", async (req, res) => {
  try {
    const input = resolveWithdrawalSchema.parse(req.body ?? {});
    const item = await finance.resolveWithdrawal(actor(req), req.params.id, "REJECTED", input.note);
    return res.json({ withdrawal: item });
  } catch (err) {
    return handleError(err, res);
  }
});

// ------------------------- HÓA ĐƠN / VAT (§11) -------------------------

/** PUT /api/finance/orders/:orderId/invoice — khách hóa đơn: ghi/đổi InvoiceRequest. */
financeRouter.put("/orders/:orderId/invoice", async (req, res) => {
  try {
    const input = invoiceRequestSchema.parse(req.body);
    const item = await finance.setInvoiceRequest(actor(req), req.params.orderId, input);
    return res.json({ invoiceRequest: item });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/finance/orders/:orderId/invoice — xem InvoiceRequest của đơn. */
financeRouter.get("/orders/:orderId/invoice", async (req, res) => {
  try {
    const item = await finance.getInvoiceRequest(actor(req), req.params.orderId);
    return res.json({ invoiceRequest: item });
  } catch (err) {
    return handleError(err, res);
  }
});

function handleError(err: unknown, res: Response) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "VALIDATION", issues: err.issues });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: "INTERNAL", message: "Lỗi hệ thống" });
}