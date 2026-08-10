// ---------------------------------------------------------------------------
// Mock backend cho demo không cần backend thật (VITE_API_MODE="mock").
// Triển khai đúng interface ApiClient; dữ liệu demo phản ánh đúng nghiệp vụ.
// ---------------------------------------------------------------------------

import type {
  Account,
  ApiClient,
  CreateOrderInput,
  OrderView,
  PricingConfigView,
  QuoteInput,
  QuoteView,
  RegisterInput,
} from "./types";
import { saveAuth, VEHICLE_LABELS } from "./api";

// ---------- dữ liệu demo ----------

/** Ngày tương đối so với hôm nay (demo: đơn luôn nhìn như "hôm nay/tuần này"). */
function day(offset: number, hhmm: string): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${hhmm}`;
}

const DEMO_CTV: Account = {
  id: "acc-ctv-1",
  username: "ctv_demo",
  phone: "0912345678",
  fullName: "Nguyễn Văn CTV",
  accountType: "CTV",
  preferredLang: "VI",
  status: "ACTIVE",
  createdAt: "2026-08-01T00:00:00.000Z",
};

const DEMO_CUSTOMER: Account = {
  id: "acc-zh-1",
  username: "user_zh",
  phone: "13800000000",
  fullName: "张伟",
  accountType: "CUSTOMER_ZH",
  preferredLang: "ZH",
  status: "ACTIVE",
  createdAt: "2026-08-01T00:00:00.000Z",
};

let ORDERS: OrderView[] = [
  {
    id: "o1",
    code: "XE-240807-001",
    service: "BAO_XE",
    status: "IN_PROGRESS",
    tripType: "ROUND_TRIP",
    waitHours: 2,
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "08:30"),
    vehicle: "7 chỗ (SUV)",
    vehicleType: "CHO7",
    pickup: { place: "Sân bay Nội Bài (HAN)", at: "08:30" },
    stops: [{ place: "Hà Nội — Phố cổ (khách sạn)" }],
    passenger: { name: "张伟", phone: "+86 138 0000 0000" },
    customerType: "NORMAL",
    price: 1250000,
    priceTransport: 1250000,
    waitingFee: 0,
    extraFee: 0,
    quoteStatus: "AUTO_PRICED",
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
    tripType: "ONE_WAY",
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "10:00"),
    vehicle: "5 chỗ",
    vehicleType: "CHO5",
    pickup: { place: "Hà Nội — Times City", at: "10:00" },
    stops: [{ place: "Sân bay Nội Bài (HAN)" }],
    passenger: { name: "王芳", phone: "+86 139 1111 2222" },
    customerType: "INVOICE",
    price: 420000,
    priceTransport: 420000,
    waitingFee: 0,
    extraFee: 0,
    quoteStatus: "AUTO_PRICED",
    thuHoAmount: 0,
    thuHoStatus: "NOT_COLLECTED",
    createdAt: day(0, "09:12"),
  },
  {
    id: "o3",
    code: "XE-240807-003",
    service: "XE_GHEP",
    status: "COMPLETED",
    tripType: "ONE_WAY",
    timeKind: "SCHEDULE",
    scheduleAt: day(-1, "07:00"),
    vehicle: "5 chỗ (ghép)",
    vehicleType: "CHO5",
    pickup: { place: "Hạ Long — Bãi Cháy", at: "07:00" },
    stops: [{ place: "Hà Nội — Mỹ Đình" }],
    passenger: { name: "李娜", phone: "+86 137 3333 4444" },
    customerType: "NORMAL",
    price: 350000,
    priceTransport: 350000,
    waitingFee: 0,
    extraFee: 0,
    quoteStatus: "AUTO_PRICED",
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
    tripType: "ONE_WAY",
    timeKind: "SCHEDULE",
    scheduleAt: day(0, "14:00"),
    vehicle: "5 chỗ (hàng)",
    vehicleType: "CHO5",
    pickup: { place: "Hà Nội — Cầu Giấy", at: "14:00" },
    stops: [{ place: "Ninh Bình — Tam Cốc" }],
    passenger: { name: "Đơn gửi hàng", phone: "0911222333" },
    customerType: "NORMAL",
    price: null,
    priceTransport: 0,
    waitingFee: 0,
    extraFee: 0,
    quoteStatus: "WAITING_QUOTE",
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
    tripType: "ONE_WAY",
    timeKind: "NOW30",
    vehicle: "5 chỗ",
    vehicleType: "CHO5",
    pickup: { place: "Hà Nội — Royal City", at: "11:30" },
    stops: [{ place: "Sân bay Nội Bài (HAN)" }],
    passenger: { name: "陈杰", phone: "+86 136 5555 6666" },
    customerType: "NORMAL",
    price: 400000,
    priceTransport: 400000,
    waitingFee: 0,
    extraFee: 0,
    quoteStatus: "AUTO_PRICED",
    thuHoAmount: 0,
    thuHoStatus: "CANCELLED",
    createdAt: day(0, "08:05"),
  },
];

// Nghiệp vụ demo giống backend: 5/7 chỗ tự động giá; còn lại chờ điều phối báo giá.
const AUTO_VEHICLES = ["CHO5", "CHO7"];

function mockQuote(input: QuoteInput): QuoteView {
  const auto = AUTO_VEHICLES.includes(input.vehicleType);
  if (!auto) {
    return { source: "MANUAL", quoteStatus: "WAITING_QUOTE", priceTransport: 0, waitingFee: 0, extraFee: 0, totalAmount: 0, roundedTo: 10000, roundingMode: "NEAREST" };
  }
  const base = 420000;
  const roundTrip = input.tripType === "ROUND_TRIP" ? 2 : 1;
  const wait = input.waitHours ? input.waitHours * 60000 : 0;
  const total = (base * roundTrip + wait) / 10000;
  return {
    source: "KM",
    quoteStatus: "AUTO_PRICED",
    priceTransport: Math.round((base * roundTrip) / 10000) * 10000,
    waitingFee: wait,
    extraFee: 0,
    totalAmount: Math.round(total) * 10000,
    roundedTo: 10000,
    roundingMode: "NEAREST",
  };
}

function buildOrder(input: CreateOrderInput): OrderView {
  const quote = mockQuote({
    service: input.service,
    tripType: input.tripType,
    vehicleType: input.vehicleType,
    waitHours: input.waitHours,
    fromLabel: input.destinations[0]?.address,
    toLabel: input.destinations[input.destinations.length - 1]?.address,
  });
  const [pickup, ...rest] = input.destinations;
  return {
    id: "o" + Date.now(),
    code: "XE-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + String(ORDERS.length + 1).padStart(3, "0"),
    service: input.service,
    status: "PENDING",
    tripType: input.tripType,
    waitHours: input.waitHours ?? undefined,
    timeKind: input.pickupSoonMin ? (input.pickupSoonMin === 15 ? "NOW15" : "NOW30") : "SCHEDULE",
    scheduleAt: input.scheduledAt ?? undefined,
    vehicle: VEHICLE_LABELS[input.vehicleType],
    vehicleType: input.vehicleType,
    pickup: { place: pickup?.address ?? "" },
    stops: (rest ?? []).map((d) => ({ place: d.address })),
    passenger: { name: input.passengerName ?? undefined, phone: input.passengerPhone ?? undefined, flight: input.flightCode ?? undefined },
    customerType: input.customerType,
    price: quote.quoteStatus === "WAITING_QUOTE" ? null : quote.totalAmount,
    priceTransport: quote.priceTransport,
    waitingFee: quote.waitingFee,
    extraFee: quote.extraFee,
    quoteStatus: quote.quoteStatus,
    thuHoAmount: input.thuHoAmount ?? 0,
    thuHoStatus: "NOT_COLLECTED",
    note: input.note ?? undefined,
    createdAt: new Date().toISOString().slice(0, 16),
  };
}

const delay = <T,>(v: T, ms = 250): Promise<T> => new Promise((res) => setTimeout(() => res(v), ms));

export const mockApi: ApiClient = {
  async login(usernameOrPhone, password) {
    const account =
      usernameOrPhone === DEMO_CTV.phone || usernameOrPhone === DEMO_CTV.username
        ? DEMO_CTV
        : usernameOrPhone === DEMO_CUSTOMER.phone || usernameOrPhone === DEMO_CUSTOMER.username
          ? DEMO_CUSTOMER
          : null;
    if (!account || password.length < 4) {
      throw new Error("Sai tài khoản hoặc mật khẩu");
    }
    const token = "demo-token-" + account.accountType;
    saveAuth(account, token);
    return delay({ account, token }, 300);
  },

  async register(input: RegisterInput) {
    const account: Account = {
      id: "acc-" + Date.now(),
      username: input.username,
      phone: input.phone,
      fullName: input.fullName ?? null,
      accountType: input.accountType,
      preferredLang: input.preferredLang ?? (input.accountType === "CUSTOMER_ZH" ? "ZH" : "VI"),
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
    };
    const token = "demo-token-" + account.accountType;
    saveAuth(account, token);
    return delay({ account, token }, 300);
  },

  async me() {
    return delay(DEMO_CTV, 200);
  },

  async quote(input: QuoteInput) {
    return delay(mockQuote(input), 300);
  },

  async getConfig(): Promise<PricingConfigView> {
    return delay(
      {
        roundingUnit: 10000,
        roundingMode: "NEAREST",
        waitingFee: { h1: 60000, h2: 120000, h4: 240000 },
        roundTripPricing: "SUM",
        kmMethod: "TIERED",
        autoPricedVehicleTypes: ["CHO5", "CHO7"],
        advanceBookingDays: 7,
      },
      200,
    );
  },

  async createOrder(input: CreateOrderInput) {
    const order = buildOrder(input);
    ORDERS = [order, ...ORDERS];
    return delay(order, 400);
  },

  async listOrders() {
    return delay([...ORDERS].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), 250);
  },

  async getOrder(id: string) {
    return delay(ORDERS.find((o) => o.id === id) ?? null, 250);
  },
};
