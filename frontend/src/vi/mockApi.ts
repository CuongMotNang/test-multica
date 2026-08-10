// ---- App CTV (tiếng Việt): kiểu dữ liệu + service layer (mock tạm) ----
// Enum/trường khớp backend (prisma schema PR #2): OrderStatus, CustomerType,
// ThuHoStatus, InvoiceRequest. Khi backend sẵn sàng: thay thân hàm bằng
// fetch("/api/...") (proxy Vite đã cấu hình /api → localhost:4000).

import { vi } from "./strings";

export type ServiceId = "DAT_XE" | "BAO_XE" | "XE_GHEP" | "GUI_HANG";
// Đồng bộ với backend: OrderStatus enum (prisma).
export type OrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DRIVER_ASSIGNED"
  | "DRIVER_ON_THE_WAY"
  | "DRIVER_ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";
export type TripType = "ONE_WAY" | "ROUND_TRIP";
export type TimeKind = "NOW15" | "NOW30" | "SCHEDULE";
export type CustomerType = "NORMAL" | "INVOICE";
// Đồng bộ backend: ThuHoStatus enum — tài xế thu, admin đối soát, CTV chuyển tiền.
export type ThuHoStatus =
  | "NOT_COLLECTED"
  | "DRIVER_COLLECTED"
  | "PARTIALLY_COLLECTED"
  | "PENDING_RECONCILIATION"
  | "PENDING_CTV_PAYMENT"
  | "CTV_PAID"
  | "CANCELLED";

export interface InvoiceInfo {
  taxName: string;
  taxCode: string;
  address: string;
  email: string;
  phone: string;
}

export interface OrderPoint {
  place: string;
  at?: string;
}

export interface Driver {
  name: string;
  phone: string;
  plate: string;
  vehicle: string;
}

export interface Order {
  id: string;
  code: string;
  service: ServiceId;
  status: OrderStatus;
  pickup: OrderPoint;
  stops: OrderPoint[];
  tripType: TripType;
  waitHours?: 1 | 2 | 4;
  timeKind: TimeKind;
  scheduleAt?: string;
  vehicle: string;
  passenger: { name: string; phone: string; flight?: string };
  customerType: CustomerType;
  invoice?: InvoiceInfo; // bắt buộc khi customerType = INVOICE
  price: number | null; // null = chờ điều phối báo giá
  thuHoAmount: number; // CTV khai báo lúc tạo đơn (0 = không thu hộ)
  thuHoStatus: ThuHoStatus; // backend quản lý chuỗi thu hộ
  note?: string;
  createdAt: string;
  driver?: Driver;
}

export type TxnKind = "COMMISSION" | "TOPUP" | "WITHDRAW";
export type TxnStatus = "DONE" | "PENDING" | "FAILED";

export interface WalletTxn {
  id: string;
  kind: TxnKind;
  title: string;
  amount: number; // dương = vào ví, âm = ra
  status: TxnStatus;
  at: string;
}

export interface Wallet {
  balance: number;
  pendingCommission: number;
  totalCommission: number;
  txns: WalletTxn[];
}

export interface NewOrderInput {
  service: ServiceId;
  vehicle: string;
  pickup: string;
  stops: string[];
  tripType: TripType;
  waitHours: 1 | 2 | 4;
  timeKind: TimeKind;
  scheduleAt: string;
  passengerName: string;
  passengerPhone: string;
  flight: string;
  note: string;
  customerType: CustomerType;
  invoice?: InvoiceInfo;
  thuHoAmount: number; // 0 = không thu hộ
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

// ---------- dữ liệu mock ----------

/** Ngày tương đối so với hôm nay (demo: đơn luôn nhìn như "hôm nay/tuần này"). */
function day(offset: number, hhmm: string): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${hhmm}`;
}

let ORDERS: Order[] = [
  {
    id: "o1",
    code: "XE-240807-001",
    service: "BAO_XE",
    status: "IN_PROGRESS",
    pickup: { place: "Sân bay Nội Bài (HAN)", at: "08:30" },
    stops: [{ place: "Hà Nội — Phố cổ (khách sạn)" }],
    tripType: "ROUND_TRIP",
    waitHours: 2,
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "08:30"),
    vehicle: "7 chỗ (SUV)",
    passenger: { name: "张伟", phone: "+86 138 0000 0000" },
    customerType: "NORMAL",
    price: 1250000,
    thuHoAmount: 1500000,
    thuHoStatus: "DRIVER_COLLECTED",
    note: "Đón tại cửa quốc tế, bảng tên khách.",
    createdAt: day(0, "07:50"),
    driver: { name: "Nguyễn Văn Hùng", phone: "0912345678", plate: "30A-123.45", vehicle: "Toyota Fortuner" },
  },
  {
    id: "o2",
    code: "XE-240807-002",
    service: "DAT_XE",
    status: "ACCEPTED",
    pickup: { place: "Hà Nội — Times City", at: "10:00" },
    stops: [{ place: "Sân bay Nội Bài (HAN)" }],
    tripType: "ONE_WAY",
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "10:00"),
    vehicle: "5 chỗ",
    passenger: { name: "王芳", phone: "+86 139 1111 2222" },
    customerType: "INVOICE",
    invoice: {
      taxName: "Công ty TNHH Du lịch Hà Nội",
      taxCode: "0101234567",
      address: "Số 12 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội",
      email: "ketoan@hanoitravel.vn",
      phone: "0243 900 0000",
    },
    price: 420000,
    thuHoAmount: 0,
    thuHoStatus: "NOT_COLLECTED",
    createdAt: day(0, "09:12"),
  },
  {
    id: "o3",
    code: "XE-240807-003",
    service: "XE_GHEP",
    status: "COMPLETED",
    pickup: { place: "Hạ Long — Bãi Cháy", at: "07:00" },
    stops: [{ place: "Hà Nội — Mỹ Đình" }],
    tripType: "ONE_WAY",
    timeKind: "SCHEDULE",
    scheduleAt: day(-1, "07:00"),
    vehicle: "5 chỗ (ghép)",
    passenger: { name: "李娜", phone: "+86 137 3333 4444" },
    customerType: "NORMAL",
    price: 350000,
    thuHoAmount: 350000,
    thuHoStatus: "CTV_PAID",
    createdAt: day(-1, "20:15"),
    driver: { name: "Trần Văn Nam", phone: "0977888999", plate: "30E-987.65", vehicle: "Kia K3" },
  },
  {
    id: "o4",
    code: "XE-240807-004",
    service: "GUI_HANG",
    status: "PENDING",
    pickup: { place: "Hà Nội — Cầu Giấy", at: "14:00" },
    stops: [{ place: "Ninh Bình — Tam Cốc" }],
    tripType: "ONE_WAY",
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "14:00"),
    vehicle: "5 chỗ (hàng)",
    passenger: { name: "Đơn gửi hàng", phone: "0911222333" },
    customerType: "NORMAL",
    price: null,
    thuHoAmount: 0,
    thuHoStatus: "NOT_COLLECTED",
    note: "2 kiện ~12kg, hàng thật.",
    createdAt: day(0, "09:40"),
  },
  {
    id: "o5",
    code: "XE-240807-005",
    service: "DAT_XE",
    status: "CANCELLED",
    pickup: { place: "Hà Nội — Royal City", at: "11:30" },
    stops: [{ place: "Sân bay Nội Bài (HAN)" }],
    tripType: "ONE_WAY",
    timeKind: "NOW30",
    vehicle: "5 chỗ",
    passenger: { name: "陈杰", phone: "+86 136 5555 6666" },
    customerType: "NORMAL",
    price: 400000,
    thuHoAmount: 0,
    thuHoStatus: "CANCELLED",
    createdAt: day(0, "08:05"),
  },
];

// Ví demo — hoa hồng do backend ghi nhận (khi admin đối soát hoàn thành), FE không tự tính.
let WALLET: Wallet = {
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

const delay = <T,>(v: T, ms = 250): Promise<T> => new Promise((res) => setTimeout(() => res(v), ms));

export const api = {
  listOrders: (): Promise<Order[]> => delay([...ORDERS].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),

  getOrder: (id: string): Promise<Order | undefined> => delay(ORDERS.find((o) => o.id === id)),

  submitOrder(input: NewOrderInput): Promise<Order> {
    const order: Order = {
      id: "o" + Date.now(),
      code: "XE-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + String(ORDERS.length + 1).padStart(3, "0"),
      service: input.service,
      status: "PENDING",
      pickup: { place: input.pickup },
      stops: input.stops.filter(Boolean).map((p) => ({ place: p })),
      tripType: input.tripType,
      waitHours: input.tripType === "ROUND_TRIP" ? input.waitHours : undefined,
      timeKind: input.timeKind,
      scheduleAt: input.timeKind === "SCHEDULE" ? input.scheduleAt : undefined,
      vehicle: input.vehicle,
      passenger: { name: input.passengerName, phone: input.passengerPhone, flight: input.flight || undefined },
      customerType: input.customerType,
      invoice: input.invoice,
      price: null,
      thuHoAmount: input.thuHoAmount,
      // CTV chỉ khai báo tiền thu hộ lúc tạo đơn; chuỗi thu hộ do tài xế/admin điều khiển.
      thuHoStatus: "NOT_COLLECTED",
      note: input.note || undefined,
      createdAt: new Date().toISOString().slice(0, 16),
    };
    ORDERS = [order, ...ORDERS];
    return delay(order, 400);
  },

  getWallet: (): Promise<Wallet> => delay(WALLET),
};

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
