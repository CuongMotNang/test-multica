import type { Request, Response, NextFunction } from "express";
import type { AccountType } from "@prisma/client";
import { verifyToken, type JwtPayload } from "../lib/jwt";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: JwtPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "UNAUTHORIZED", message: "Thiếu token" });
  }
  try {
    req.auth = verifyToken(header.slice("Bearer ".length));
    return next();
  } catch {
    return res.status(401).json({ error: "UNAUTHORIZED", message: "Token không hợp lệ" });
  }
}

// RBAC — quyền theo loại tài khoản, KHÔNG theo ngôn ngữ đang chọn.
export function requireRole(...roles: AccountType[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) return res.status(401).json({ error: "UNAUTHORIZED" });
    if (!roles.includes(req.auth.accountType)) {
      return res.status(403).json({ error: "FORBIDDEN", message: "Không đủ quyền" });
    }
    return next();
  };
}
