import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { authRouter } from "./modules/auth/auth.routes";

export function createApp() {
  const app = express();
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ ok: true, service: "xechung-backend", ts: new Date().toISOString() }));

  app.use("/api/auth", authRouter);

  // 404
  app.use((_req, res) => res.status(404).json({ error: "NOT_FOUND" }));

  return app;
}
