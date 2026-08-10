// ---- App CTV (tiếng Việt): facade shim trên lib dùng chung ----
// `api` = client thật (src/lib/api.ts — real fetch, VITE_API_MODE=mock để demo).
// Ví/hoa hồng/rút tiền = DEMO (chờ backend Finance & ThuHo API merge — BackenDeveloper).
// Enum/field khớp backend (prisma): OrderStatus, CustomerType, ThuHoStatus.

import type {
  CustomerType,
  InvoiceInfo,
  OrderPoint,
  OrderStatus,
  OrderView,
  ServiceId,
  ThuHoStatus,
  TimeKind,
  TripType,
  TxnKind,
  TxnStatus,
  WalletTxn,
} from "../lib/types";
import { api, errorMessage, getAccount, isAuthed, clearAuth, saveAuth } from "../lib/api";
import { vi } from "./strings";

export type {
  CustomerType,
  InvoiceInfo,
  OrderPoint,
  OrderStatus,
  ServiceId,
  ThuHoStatus,
  TimeKind,
  TripType,
  TxnKind,
  TxnStatus,
  WalletTxn,
} from "../lib/types";

// Màn hình CTV đọc `Order` — giờ là view model dùng chung (đã map từ BackendOrder).
export type Order = OrderView;
export type Driver = OrderView["driver"];

export interface Wallet {
  balance: number;
  pendingCommission: number;
  totalCommission: number;
  txns: WalletTxn[];
}

// ---------- helpers hiển thị ----------

export function fmtVND(n: number | null): string {
  if (n === null) return vi.order.quote;
  return n.toLocaleString("vi-VN") + " ₫";
}

const STATUS_COLOR: Record<OrderStatus, string> = {
  PENDING: "bg-st-pending/10 text-st-pending",
  ACCEPTED: "bg-st-accepted/10 text-st-accepted",
  DRIVER_ASSIGNED: "bg-st-assigned/10 text-st-assigned",
  DRIVER_ON_THE_WAY: "bg-st-onway/10 text-st-onway",
  DRIVER_ARRIVED: "bg-st-arrived/10 text-st-arrived",
  IN_PROGRESS: "bg-st-progress/10 text-st-progress",
  COMPLETED: "bg-st-completed/10 text-st-completed",
  CANCELLED: "bg-st-cancelled/10 text-st-cancelled",
};

export function statusPill(status: OrderStatus): string {
  return `inline-flex items-center rounded-pill px-2.5 py-1 text-xs font-semibold ${STATUS_COLOR[status]}`;
}

export function serviceLabel(s: ServiceId): string {
  return vi.service[s];
}

/** Mốc trạng thái để vẽ timeline chi tiết chuyến (đồng bộ backend). */
export const TIMELINE: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: vi.status.PENDING },
  { status: "ACCEPTED", label: vi.status.ACCEPTED },
  { status: "DRIVER_ASSIGNED", label: vi.status.DRIVER_ASSIGNED },
  { status: "DRIVER_ON_THE_WAY", label: vi.status.DRIVER_ON_THE_WAY },
  { status: "DRIVER_ARRIVED", label: vi.status.DRIVER_ARRIVED },
  { status: "IN_PROGRESS", label: vi.status.IN_PROGRESS },
  { status: "COMPLETED", label: vi.status.COMPLETED },
];

/** Trạng thái thu hộ (chuỗi backend: tài xế thu → admin đối soát → CTV chuyển tiền). */
export const THUHO_TIMELINE: { status: ThuHoStatus; label: string }[] = [
  { status: "NOT_COLLECTED", label: vi.thuhoStatus.NOT_COLLECTED },
  { status: "DRIVER_COLLECTED", label: vi.thuhoStatus.DRIVER_COLLECTED },
  { status: "PARTIALLY_COLLECTED", label: vi.thuhoStatus.PARTIALLY_COLLECTED },
  { status: "PENDING_RECONCILIATION", label: vi.thuhoStatus.PENDING_RECONCILIATION },
  { status: "PENDING_CTV_PAYMENT", label: vi.thuhoStatus.PENDING_CTV_PAYMENT },
  { status: "CTV_PAID", label: vi.thuhoStatus.CTV_PAID },
];

// ---------- Ví: DEMO (chờ Finance & ThuHo API — BackenDeveloper) ----------
// Hoa hồng do backend ghi nhận khi admin đối soát hoàn thành — FE không tự tính.

const DEMO_WALLET: Wallet = {
  balance: 1840000,
  pendingCommission: 320000,
  totalCommission: 5720000,
  txns: [
    { id: "t1", kind: "COMMISSION", title: "Hoa hồng đơn XE-240806-012", amount: 180000, status: "DONE", at: "2026-08-06 21:40" },
    { id: "t2", kind: "COMMISSION", title: "Hoa hồng đơn XE-240806-009", amount: 140000, status: "DONE", at: "2026-08-06 18:05" },
    { id: "t3", kind: "WITHDRAW", title: "Rút về ngân hàng Vietcombank *8899", amount: -2000000, status: "DONE", at: "2026-08-05 10:12" },
    { id: "t4", kind: "COMMISSION", title: "Hoa hồng đơn XE-240805-021", amount: 220000, status: "PENDING", at: "2026-08-05 22:30" },
    { id: "t5", kind: "TOPUP", title: "Nạp tiền — nạp lần đầu", amount: 500000, status: "DONE", at: "2026-08-01 09:00" },
  ],
};

export async function getWallet(): Promise<Wallet> {
  return DEMO_WALLET;
}

export { api, errorMessage, getAccount, isAuthed, clearAuth, saveAuth };
