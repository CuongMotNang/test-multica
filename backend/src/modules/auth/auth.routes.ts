import { Router } from "express";
import { registerSchema, loginSchema } from "./auth.schema";
import * as authService from "./auth.service";
import { AuthError } from "./auth.service";
import { requireAuth } from "../../middleware/auth";
import { ZodError } from "zod";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  try {
    const input = registerSchema.parse(req.body);
    const result = await authService.register(input);
    return res.status(201).json(result);
  } catch (err) {
    return handleError(err, res);
  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await authService.login(input);
    return res.json(result);
  } catch (err) {
    return handleError(err, res);
  }
});

authRouter.get("/me", requireAuth, async (req, res) => {
  try {
    const account = await authService.getMe(req.auth!.sub);
    return res.json({ account });
  } catch (err) {
    return handleError(err, res);
  }
});

function handleError(err: unknown, res: import("express").Response) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "VALIDATION", issues: err.issues });
  }
  if (err instanceof AuthError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: "INTERNAL", message: "Lỗi hệ thống" });
}
