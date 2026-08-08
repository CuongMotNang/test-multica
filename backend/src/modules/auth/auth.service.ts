import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { signToken } from "../../lib/jwt";
import type { RegisterInput, LoginInput } from "./auth.schema";
import { Lang, type Account } from "@prisma/client";

export class AuthError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

function publicAccount(a: Account) {
  const { passwordHash, ...rest } = a;
  return rest;
}

export async function register(input: RegisterInput) {
  const existing = await prisma.account.findFirst({
    where: { OR: [{ username: input.username }, { phone: input.phone }] },
    select: { username: true, phone: true },
  });
  if (existing) {
    const field = existing.username === input.username ? "tên đăng nhập" : "số điện thoại";
    throw new AuthError(409, "DUPLICATE", `Đã tồn tại ${field}`);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const account = await prisma.account.create({
    data: {
      username: input.username,
      phone: input.phone,
      passwordHash,
      fullName: input.fullName,
      accountType: input.accountType,
      preferredLang: input.preferredLang ? (input.preferredLang as Lang) : input.accountType === "CUSTOMER_ZH" ? Lang.ZH : Lang.VI,
    },
  });

  const token = signToken({ sub: account.id, accountType: account.accountType, username: account.username });
  return { account: publicAccount(account), token };
}

export async function login(input: LoginInput) {
  const account = await prisma.account.findFirst({
    where: { OR: [{ username: input.usernameOrPhone }, { phone: input.usernameOrPhone }] },
  });
  if (!account) throw new AuthError(401, "INVALID_CREDENTIALS", "Sai tài khoản hoặc mật khẩu");
  if (account.status === "LOCKED") throw new AuthError(403, "LOCKED", "Tài khoản đã bị khóa");

  const ok = await bcrypt.compare(input.password, account.passwordHash);
  if (!ok) throw new AuthError(401, "INVALID_CREDENTIALS", "Sai tài khoản hoặc mật khẩu");

  const token = signToken({ sub: account.id, accountType: account.accountType, username: account.username });
  return { account: publicAccount(account), token };
}

export async function getMe(accountId: string) {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) throw new AuthError(404, "NOT_FOUND", "Không tìm thấy tài khoản");
  return publicAccount(account);
}
