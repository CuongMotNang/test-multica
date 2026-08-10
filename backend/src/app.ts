import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { authRouter } from "./modules/auth/auth.routes";
import { ordersRouter } from "./modules/orders/orders.routes";
import { pricingRouter } from "./modules/pricing/pricing.routes";
import { financeRouter } from "./modules/finance/finance.routes";

export function createApp() {
  const app = express();
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ ok: true, service: "xechung-backend", ts: new Date().toISOString() }));

  app.use("/api/auth", authRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/pricing", pricingRouter);
  app.use("/api/finance", financeRouter);

  // 404
  app.use((_req, res) => res.status(404).json({ error: "NOT_FOUND" }));

  return app;
}
