import type { ThuHoStatus } from "@prisma/client";

// ---------------------------------------------------------------------------
// Máy trạng thái Thu hộ (§16.8) — 7 trạng thái.
// Chuỗi chính: NOT_COLLECTED → DRIVER_COLLECTED | PARTIALLY_COLLECTED →
// PENDING_RECONCILIATION → PENDING_CTV_PAYMENT → CTV_PAID.
// CANCELLED là trạng thái cuối (đơn hủy / thu hộ vô hiệu).
// Tài xế thu tiền khách, admin đối soát/hoàn thành — mọi bước do Admin ghi nhận.
// ---------------------------------------------------------------------------

const FORWARD: Record<ThuHoStatus, ThuHoStatus[]> = {
  NOT_COLLECTED: ["DRIVER_COLLECTED", "PARTIALLY_COLLECTED"],
  PARTIALLY_COLLECTED: ["DRIVER_COLLECTED", "PENDING_RECONCILIATION"],
  DRIVER_COLLECTED: ["PENDING_RECONCILIATION"],
  PENDING_RECONCILIATION: ["PENDING_CTV_PAYMENT"],
  PENDING_CTV_PAYMENT: ["CTV_PAID"],
  CTV_PAID: [],
  CANCELLED: [],
};

const TERMINAL: ThuHoStatus[] = ["CTV_PAID", "CANCELLED"];

export function isThuHoTerminal(status: ThuHoStatus): boolean {
  return TERMINAL.includes(status);
}

/** Bước hợp lệ từ trạng thái hiện tại (ngoài ra còn có CANCELLED — hủy bất kỳ lúc nào trước khi kết thúc). */
export function canThuHoTransition(from: ThuHoStatus, to: ThuHoStatus): boolean {
  if (isThuHoTerminal(from)) return false;
  if (to === "CANCELLED") return true; // hủy bất cứ lúc nào trước khi CTV_PAID
  return FORWARD[from]?.includes(to) ?? false;
}

/** Khi chuyển sang trạng thái "đã thu" (đủ/thiếu) cần lượng tiền thực tế. */
export function requiresAmountCollected(to: ThuHoStatus): boolean {
  return to === "DRIVER_COLLECTED" || to === "PARTIALLY_COLLECTED";
}

/** Số dư khả dụng = Σ IN − Σ OUT − Σ withdrawal PENDING. Không bao giờ âm. */
export function availableWalletBalance(totalIn: number, totalOut: number, pendingWithdrawalSum: number): number {
  return Math.max(totalIn - totalOut - pendingWithdrawalSum, 0);
}

/** Có đủ số dư khả dụng không? PENDING đã cộng dồn nên withdrawal tiếp theo phải đứng. */
export function canWithdraw(available: number, amount: number): boolean {
  return amount <= available;
}

export const THUHO_STATUS_FLOW: ThuHoStatus[] = [
  "NOT_COLLECTED",
  "DRIVER_COLLECTED",
  "PARTIALLY_COLLECTED",
  "PENDING_RECONCILIATION",
  "PENDING_CTV_PAYMENT",
  "CTV_PAID",
];