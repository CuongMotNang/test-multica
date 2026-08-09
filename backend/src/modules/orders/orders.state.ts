import type { OrderStatus } from "@prisma/client";

// ---------------------------------------------------------------------------
// Máy trạng thái đơn (OrderStatus) — §12 & §19.1.
// Cập nhật bởi: hệ thống (khi tạo), Admin/Điều phối (các bước), người đặt/Admin (hủy).
// ---------------------------------------------------------------------------

// Chuyển trạng thái tiến trình (Admin) — tuần tự 1 bước.
const FORWARD: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["ACCEPTED"],
  ACCEPTED: ["DRIVER_ASSIGNED"],
  DRIVER_ASSIGNED: ["DRIVER_ON_THE_WAY"],
  DRIVER_ON_THE_WAY: ["DRIVER_ARRIVED"],
  DRIVER_ARRIVED: ["IN_PROGRESS"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const TERMINAL: OrderStatus[] = ["COMPLETED", "CANCELLED"];

// Trạng thái "chưa thực hiện" — người đặt chỉ được hủy trước khi chuyến bắt đầu (§12.4).
const NOT_STARTED: OrderStatus[] = [
  "PENDING",
  "ACCEPTED",
  "DRIVER_ASSIGNED",
  "DRIVER_ON_THE_WAY",
  "DRIVER_ARRIVED",
];

export function isTerminal(status: OrderStatus): boolean {
  return TERMINAL.includes(status);
}

/** Người đặt (CTV/khách) có được chuyển tới `to` không? Chỉ hủy đơn trước khi thực hiện. */
export function canCreatorTransition(from: OrderStatus, to: OrderStatus): boolean {
  return to === "CANCELLED" && NOT_STARTED.includes(from);
}

/** Admin/điều phối viên có được chuyển tới `to` không? */
export function canAdminTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (isTerminal(from)) return false;
  if (to === "CANCELLED") return true; // hủy bất kỳ lúc nào trước khi hoàn thành
  return FORWARD[from]?.includes(to) ?? false;
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "PENDING",
  "ACCEPTED",
  "DRIVER_ASSIGNED",
  "DRIVER_ON_THE_WAY",
  "DRIVER_ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
];
