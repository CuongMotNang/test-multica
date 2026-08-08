import { z } from "zod";

// Chỉ cho phép tự đăng ký với 2 loại tài khoản app; Admin/Super do Super Admin tạo.
export const registerSchema = z
  .object({
    username: z.string().min(3).max(50),
    phone: z.string().min(8).max(20),
    password: z.string().min(8).max(100),
    confirmPassword: z.string(),
    fullName: z.string().max(120).optional(),
    accountType: z.enum(["CTV", "CUSTOMER_ZH"]).default("CTV"),
    preferredLang: z.enum(["VI", "ZH"]).optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  usernameOrPhone: z.string().min(3),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
