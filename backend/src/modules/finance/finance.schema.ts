import { z } from "zod";

// ---------------------------------------------------------------------------
// Finance & Thu Hộ — schemas (zod) for request validation.
// Thu hộ 7 trạng thái (§16.8): NOT_COLLECTED → DRIVER_COLLECTED →
// PARTIALLY_COLLECTED → PENDING_RECONCILIATION → PENDING_CTV_PAYMENT → CTV_PAID
// (+ CANCELLED khi đơn hủy). Ví & hoa hồng 10% ghi khi admin hoàn thành đơn;
// rút tiền QR: PENDING → PAID | REJECTED.
// ---------------------------------------------------------------------------

// Admin ghi nhận quá trình thu hộ / đối soát / xác nhận CTV đã trả.
export const thuHoTransitionSchema = z
  .object({
    toStatus: z.enum([
      "NOT_COLLECTED",
      "DRIVER_COLLECTED",
      "PARTIALLY_COLLECTED",
      "PENDING_RECONCILIATION",
      "PENDING_CTV_PAYMENT",
      "CTV_PAID",
      "CANCELLED",
    ]),
    // Bắt buộc khi chuyển sang DRIVER_COLLECTED / PARTIALLY_COLLECTED:
    // số tiền thực tế tài xế đã thu được (≤ amountDue).
    amountCollected: z.number().int().nonnegative().optional(),
    note: z.string().max(500).optional().nullable(),
  })
  .superRefine((d, ctx) => {
    if (
      (d.toStatus === "DRIVER_COLLECTED" || d.toStatus === "PARTIALLY_COLLECTED") &&
      d.amountCollected == null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cần amountCollected khi ghi nhận tài xế đã thu",
        path: ["amountCollected"],
      });
    }
  });

// CTV tạo yêu cầu rút tiền từ ví (QR). amount > 0, không vượt số dư khả dụng.
export const createWithdrawalSchema = z.object({
  amount: z.number().int().positive(),
  bank: z.string().max(60).optional().nullable(),
  accNo: z.string().max(40).optional().nullable(),
  holder: z.string().max(120).optional().nullable(),
  qrUrl: z.string().max(500).optional().nullable(),
  note: z.string().max(500).optional().nullable(),
});

// Admin duyệt / từ chối yêu cầu rút tiền.
export const resolveWithdrawalSchema = z.object({
  note: z.string().max(500).optional().nullable(),
});

// Hóa đơn/VAT theo InvoiceRequest (khách hóa đơn, §11).
export const invoiceRequestSchema = z.object({
  taxName: z.string().max(200).optional().nullable(),
  taxCode: z.string().max(40).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email().max(120).optional().nullable(),
  note: z.string().max(500).optional().nullable(),
});

export type ThuHoTransitionInput = z.infer<typeof thuHoTransitionSchema>;
export type CreateWithdrawalInput = z.infer<typeof createWithdrawalSchema>;
export type ResolveWithdrawalInput = z.infer<typeof resolveWithdrawalSchema>;
export type InvoiceRequestInput = z.infer<typeof invoiceRequestSchema>;