import { Router, type Response } from "express";
import { ZodError } from "zod";
import { createOrderSchema, transitionSchema, manualPriceSchema } from "./orders.schema";
import * as ordersService from "./orders.service";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../lib/errors";

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

function actor(req: import("express").Request) {
  return { id: req.auth!.sub, accountType: req.auth!.accountType };
}

/** POST /api/orders — tạo đơn (Booking): 4 dịch vụ, ≤3 điểm đến, đặt trước ≤7 ngày. */
ordersRouter.post("/", async (req, res) => {
  try {
    const input = createOrderSchema.parse(req.body);
    const order = await ordersService.createOrder(req.auth!.sub, input);
    return res.status(201).json({ order });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/orders — danh sách đơn của tài khoản (Admin: tất cả). */
ordersRouter.get("/", async (req, res) => {
  try {
    const { status, service, limit } = req.query as { status?: string; service?: string; limit?: string };
    const orders = await ordersService.listOrders(actor(req), {
      status,
      service,
      limit: limit ? Number(limit) : undefined,
    });
    return res.json({ orders });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/orders/:id — chi tiết đơn (hành trình, giá, tài xế, lịch sử trạng thái). */
ordersRouter.get("/:id", async (req, res) => {
  try {
    const order = await ordersService.getOrderDetail(actor(req), req.params.id);
    return res.json({ order });
  } catch (err) {
    return handleError(err, res);
  }
});

/** POST /api/orders/:id/status — chuyển trạng thái theo máy trạng thái (ghi StatusHistory). */
ordersRouter.post("/:id/status", async (req, res) => {
  try {
    const input = transitionSchema.parse(req.body);
    const order = await ordersService.transitionOrder(actor(req), req.params.id, input);
    return res.json({ order });
  } catch (err) {
    return handleError(err, res);
  }
});

/** POST /api/orders/:id/manual-price — báo giá thủ công (Admin, §9.6). */
ordersRouter.post("/:id/manual-price", async (req, res) => {
  try {
    const input = manualPriceSchema.parse(req.body);
    const order = await ordersService.manualPriceOrder(actor(req), req.params.id, input);
    return res.json({ order });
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
