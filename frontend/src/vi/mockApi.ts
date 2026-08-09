// ---- App CTV (tiếng Việt): kiểu dữ liệu + service layer (mock tạm) ----
// Khi backend sẵn sàng: thay phần thân các hàm bằng fetch("/api/...")
// (proxy Vite đã cấu hình /api → localhost:4000).

import { vi } from "./strings";

export type ServiceId = "DAT_XE" | "BAO_XE" | "XE_GHEP" | "GUI_HANG";
export type OrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "ASSIGNED"
  | "ON_WAY"
  | "ARRIVED"
  | "PROGRESS"
  | "COMPLETED"
  | "CANCELLED";
export type TripType = "ONE_WAY" | "ROUND_TRIP";
export type TimeKind = "NOW15" | "NOW30" | "SCHEDULE";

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
  price: number | null; // null = chờ điều phối báo giá
  collected: boolean;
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
}

// ---------- helpers hiển thị ----------

export function fmtVND(n: number | null): string {
  if (n === null) return vi.order.quote;
  return n.toLocaleString("vi-VN") + " ₫";
}

const STATUS_COLOR: Record<OrderStatus, string> = {
  PENDING: "bg-st-pending/10 text-st-pending",
  ACCEPTED: "bg-st-accepted/10 text-st-accepted",
  ASSIGNED: "bg-st-assigned/10 text-st-assigned",
  ON_WAY: "bg-st-onway/10 text-st-onway",
  ARRIVED: "bg-st-arrived/10 text-st-arrived",
  PROGRESS: "bg-st-progress/10 text-st-progress",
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
    status: "PROGRESS",
    pickup: { place: "Sân bay Nội Bài (HAN)", at: "08:30" },
    stops: [{ place: "Hà Nội — Phố cổ (khách sạn)" }],
    tripType: "ROUND_TRIP",
    waitHours: 2,
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "08:30"),
    vehicle: "7 chỗ (SUV)",
    passenger: { name: "张伟", phone: "+86 138 0000 0000" },
    price: 1250000,
    collected: false,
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
    price: 420000,
    collected: false,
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
    price: 350000,
    collected: true,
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
    price: null,
    collected: false,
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
    price: 400000,
    collected: false,
    createdAt: day(0, "08:05"),
  },
];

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
      price: null,
      collected: false,
      note: input.note || undefined,
      createdAt: new Date().toISOString().slice(0, 16),
    };
    ORDERS = [order, ...ORDERS];
    return delay(order, 400);
  },

  collectPayment(orderId: string, method: string, amount: number): Promise<Order> {
    ORDERS = ORDERS.map((o) => (o.id === orderId ? { ...o, collected: true, status: "COMPLETED" as OrderStatus } : o));
    WALLET = {
      ...WALLET,
      pendingCommission: WALLET.pendingCommission + Math.round(amount * 0.1),
      txns: [
        {
          id: "t" + Date.now(),
          kind: "COMMISSION",
          title: `Hoa hồng đơn ${ORDERS.find((o) => o.id === orderId)?.code ?? orderId} — thu ${method}`,
          amount: Math.round(amount * 0.1),
          status: "PENDING",
          at: new Date().toISOString().slice(0, 16).replace("T", " "),
        },
        ...WALLET.txns,
      ],
    };
    return delay(ORDERS.find((o) => o.id === orderId)!);
  },

  getWallet: (): Promise<Wallet> => delay(WALLET),
};

/** Mốc trạng thái để vẽ timeline chi tiết chuyến. */
export const TIMELINE: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: vi.status.PENDING },
  { status: "ACCEPTED", label: vi.status.ACCEPTED },
  { status: "ASSIGNED", label: vi.status.ASSIGNED },
  { status: "ON_WAY", label: vi.status.ON_WAY },
  { status: "ARRIVED", label: vi.status.ARRIVED },
  { status: "PROGRESS", label: vi.status.PROGRESS },
  { status: "COMPLETED", label: vi.status.COMPLETED },
];
