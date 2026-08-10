// ---------------------------------------------------------------------------
// Kiểu dữ liệu dùng chung FE (App khách 中文 + App CTV).
// Enum/field đồng bộ với backend (prisma schema + REST API, đã merge vào main).
// Money là số nguyên VND.
// ---------------------------------------------------------------------------

export type ServiceId = "DAT_XE" | "BAO_XE" | "XE_GHEP" | "GUI_HANG";
export type TripType = "ONE_WAY" | "ROUND_TRIP";
export type VehicleType = "CHO5" | "CHO7" | "CARNIVAL" | "CHO16" | "CHO29" | "CHO45" | "BAN_TAI";
export type CustomerType = "NORMAL" | "INVOICE";
export type AccountType = "CTV" | "CUSTOMER_ZH" | "ADMIN" | "SUPER_ADMIN";
export type TimeKind = "NOW15" | "NOW30" | "SCHEDULE";
export type Lang = "VI" | "ZH";

// Đồng bộ backend: enum OrderStatus (prisma).
export type OrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DRIVER_ASSIGNED"
  | "DRIVER_ON_THE_WAY"
  | "DRIVER_ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type QuoteStatus = "AUTO_PRICED" | "WAITING_QUOTE" | "QUOTED" | "PRICE_CONFIRMED";

// Đồng bộ backend: enum ThuHoStatus — tài xế thu, admin đối soát, CTV chuyển tiền.
export type ThuHoStatus =
  | "NOT_COLLECTED"
  | "DRIVER_COLLECTED"
  | "PARTIALLY_COLLECTED"
  | "PENDING_RECONCILIATION"
  | "PENDING_CTV_PAYMENT"
  | "CTV_PAID"
  | "CANCELLED";

// ---------- API wire types (khớp JSON backend) ----------

export interface Account {
  id: string;
  username: string;
  phone: string;
  fullName: string | null;
  accountType: AccountType;
  preferredLang: Lang | null;
  status: "ACTIVE" | "LOCKED";
  createdAt: string;
}

export interface Destination {
  seq: number;
  address: string;
  placeId?: string | null;
  lat?: number | null;
  lng?: number | null;
  isAirport: boolean;
}

export interface BackendOrder {
  id: string;
  code: string;
  createdByAccountId: string;
  sourceApp: AccountType;
  langOfOrder: Lang | null;
  service: ServiceId;
  tripType: TripType;
  vehicleType: VehicleType;
  customerType: CustomerType;
  scheduledAt: string | null;
  pickupSoonMin: 15 | 30 | null;
  waitHours: 1 | 2 | 4 | null;
  passengerName: string | null;
  passengerPhone: string | null;
  pickupNote: string | null;
  flightCode: string | null;
  status: OrderStatus;
  quoteStatus: QuoteStatus;
  priceTransport: number;
  waitingFee: number;
  extraFee: number;
  thuHoAmount: number;
  totalAmount: number;
  driverId: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  destinations: Destination[];
  route?: { distanceKm: number; durationMin: number | null; polyline: string | null } | null;
  pricingSnapshot?: { source: string; breakdown: unknown; roundedTo: number } | null;
  statusHistory?: { status: OrderStatus; note: string | null; changedByAccountId: string | null; createdAt: string }[];
  driver?: { id: string; name: string; phone: string; vehicles?: { plate: string; name: string | null }[] } | null;
  thuHo?: { amountDue: number; amountCollected: number; status: ThuHoStatus; confirmedAt: string | null; paidCtvAt: string | null } | null;
}

export interface BackendQuote {
  source: "ROUTE" | "KM" | "MANUAL";
  quoteStatus: QuoteStatus;
  priceTransport: number;
  waitingFee: number;
  extraFee: number;
  totalAmount: number;
  roundedTo: number;
  roundingMode: string;
  breakdown: Record<string, unknown>;
}

export interface BackendPricingConfig {
  rounding_unit: number;
  rounding_mode: "NEAREST" | "UP";
  waiting_fee: { h1?: number | null; h2?: number | null; h4?: number | null; overtime?: number | null };
  round_trip_pricing: "SUM" | "PACKAGE";
  km_method: "TIERED" | "LAST_TIER";
  auto_priced_vehicle_types: VehicleType[];
  advance_booking_days: number;
}

// ---------- Inputs gửi lên backend ----------

export interface CreateOrderInput {
  service: ServiceId;
  tripType: TripType;
  vehicleType: VehicleType;
  customerType: CustomerType;
  scheduledAt?: string | null; // ISO datetime có offset
  pickupSoonMin?: 15 | 30 | null;
  waitHours?: 1 | 2 | 4 | null;
  destinations: { address: string; isAirport?: boolean }[];
  distanceKm?: number | null;
  durationMin?: number | null;
  passengerName?: string | null;
  passengerPhone?: string | null;
  pickupNote?: string | null;
  flightCode?: string | null;
  thuHoAmount?: number | null;
  note?: string | null;
}

export interface QuoteInput {
  service: ServiceId;
  tripType: TripType;
  vehicleType: VehicleType;
  waitHours?: 1 | 2 | 4 | null;
  fromLabel?: string | null;
  toLabel?: string | null;
  distanceKm?: number | null;
  durationMin?: number | null;
}

export interface RegisterInput {
  username: string;
  phone: string;
  password: string;
  confirmPassword: string;
  fullName?: string;
  accountType: "CTV" | "CUSTOMER_ZH";
  preferredLang?: Lang;
}

// ---------- View models (thứ màn hình tiêu thụ) ----------

export interface InvoiceInfo {
  taxName: string;
  taxCode: string;
  address: string;
  email: string;
  phone: string;
}

export interface OrderView {
  id: string;
  code: string;
  service: ServiceId;
  status: OrderStatus;
  tripType: TripType;
  waitHours?: 1 | 2 | 4;
  timeKind: TimeKind;
  scheduleAt?: string;
  vehicle: string; // nhãn hiển thị (vi) — zh tự map vehicleType
  vehicleType: VehicleType;
  pickup: { place: string; at?: string };
  stops: { place: string; at?: string }[];
  passenger: { name?: string; phone?: string; flight?: string };
  customerType: CustomerType;
  invoice?: InvoiceInfo; // chỉ có sau khi tạo (backend InvoiceRequest API ở increment sau)
  price: number | null; // null = WAITING_QUOTE
  priceTransport: number;
  waitingFee: number;
  extraFee: number;
  quoteStatus: QuoteStatus;
  thuHoAmount: number;
  thuHoStatus: ThuHoStatus;
  note?: string;
  createdAt: string;
  driver?: { name: string; phone: string; plate: string; vehicle: string };
}

export interface QuoteView {
  source: "ROUTE" | "KM" | "MANUAL";
  quoteStatus: QuoteStatus;
  priceTransport: number;
  waitingFee: number;
  extraFee: number;
  totalAmount: number;
  roundedTo: number;
  roundingMode: string;
}

export interface PricingConfigView {
  roundingUnit: number;
  roundingMode: "NEAREST" | "UP";
  waitingFee: { h1?: number | null; h2?: number | null; h4?: number | null; overtime?: number | null };
  roundTripPricing: "SUM" | "PACKAGE";
  kmMethod: "TIERED" | "LAST_TIER";
  autoPricedVehicleTypes: VehicleType[];
  advanceBookingDays: number;
}

// ---------- Api client contract ----------

export interface LoginResult {
  account: Account;
  token: string;
}

// ---------- Ví (FE demo — backend Finance & ThuHo API ở increment sau) ----------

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

export interface ApiClient {
  login(usernameOrPhone: string, password: string): Promise<LoginResult>;
  register(input: RegisterInput): Promise<LoginResult>;
  me(): Promise<Account>;
  quote(input: QuoteInput): Promise<QuoteView>;
  getConfig(): Promise<PricingConfigView>;
  createOrder(input: CreateOrderInput): Promise<OrderView>;
  listOrders(q?: { status?: OrderStatus; service?: ServiceId }): Promise<OrderView[]>;
  getOrder(id: string): Promise<OrderView | null>;
}
