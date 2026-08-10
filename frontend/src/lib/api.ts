// ---------------------------------------------------------------------------
// API client thật (fetch) cho cả 2 app — main path khi backend chạy.
// Base URL: VITE_API_BASE (mặc định "/api" → Vite proxy → localhost:4000).
// Nếu VITE_API_MODE="mock" thì dùng mockImpl (demo không cần backend).
// Lỗi/loading: ApiError thống nhất; 401 tự xoá token.
// ---------------------------------------------------------------------------

import type {
  ApiClient,
  BackendOrder,
  BackendPricingConfig,
  BackendQuote,
  CreateOrderInput,
  LoginResult,
  OrderView,
  PricingConfigView,
  QuoteInput,
  QuoteView,
  RegisterInput,
  TimeKind,
  VehicleType,
} from "./types";
import { mockApi } from "./mockImpl";

const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";
export const API_MODE: "real" | "mock" = import.meta.env.VITE_API_MODE === "mock" ? "mock" : "real";

export type {
  ApiClient,
  CreateOrderInput,
  LoginResult,
  OrderView,
  PricingConfigView,
  QuoteInput,
  QuoteView,
  RegisterInput,
} from "./types";

// ---------- Auth storage ----------

const TOKEN_KEY = "xechung_token";
const ACCOUNT_KEY = "xechung_account";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function getAccount(): import("./types").Account | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    return raw ? (JSON.parse(raw) as import("./types").Account) : null;
  } catch {
    return null;
  }
}
export function saveAuth(account: unknown, token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}
export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ACCOUNT_KEY);
}
export function isAuthed(): boolean {
  return getToken() !== null;
}

// ---------- Error ----------

export class ApiError extends Error {
  constructor(
    public status: number, // 0 = lỗi mạng
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Lỗi không xác định";
}

// ---------- Fetch wrapper ----------

interface RequestOpts {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean; // mặc định true
}

async function request<T>(path: string, opts: RequestOpts = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (opts.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Không kết nối được máy chủ. Backend chưa chạy? (xem README)");
  }

  if (!res.ok) {
    let code = "ERROR";
    let message = `Lỗi máy chủ (${res.status})`;
    try {
      const j = (await res.json()) as { error?: string; message?: string };
      if (j.error) code = j.error;
      if (j.message) message = j.message;
    } catch {
      /* body không phải JSON */
    }
    if (res.status === 401) clearAuth();
    throw new ApiError(res.status, code, message);
  }
  return (await res.json()) as T;
}

// ---------- Mapping backend → view models ----------

export const VEHICLE_LABELS: Record<VehicleType, string> = {
  CHO5: "5 chỗ",
  CHO7: "7 chỗ (SUV)",
  CARNIVAL: "Carnival",
  CHO16: "16 chỗ",
  CHO29: "29 chỗ",
  CHO45: "45 chỗ",
  BAN_TAI: "Bán tải",
};

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function toOrderView(o: BackendOrder): OrderView {
  const dests = o.destinations ?? [];
  const pickup = dests.find((d) => d.seq === 0) ?? dests[0];
  const stops = dests.filter((d) => d.seq !== 0).map((d) => ({ place: d.address }));
  const timeKind: TimeKind = o.pickupSoonMin ? (o.pickupSoonMin === 15 ? "NOW15" : "NOW30") : "SCHEDULE";
  const waitingQuote = o.quoteStatus === "WAITING_QUOTE";
  return {
    id: o.id,
    code: o.code,
    service: o.service,
    status: o.status,
    tripType: o.tripType,
    waitHours: o.waitHours ?? undefined,
    timeKind,
    scheduleAt: o.scheduledAt ?? undefined,
    vehicle: VEHICLE_LABELS[o.vehicleType] ?? o.vehicleType,
    vehicleType: o.vehicleType,
    pickup: { place: pickup?.address ?? "", at: o.scheduledAt ? fmtTime(o.scheduledAt) : undefined },
    stops,
    passenger: {
      name: o.passengerName ?? undefined,
      phone: o.passengerPhone ?? undefined,
      flight: o.flightCode ?? undefined,
    },
    customerType: o.customerType,
    price: waitingQuote ? null : o.totalAmount,
    priceTransport: o.priceTransport,
    waitingFee: o.waitingFee,
    extraFee: o.extraFee,
    quoteStatus: o.quoteStatus,
    thuHoAmount: o.thuHoAmount ?? 0,
    thuHoStatus: o.thuHo?.status ?? "NOT_COLLECTED",
    note: o.note ?? undefined,
    createdAt: o.createdAt,
    driver: o.driver
      ? {
          name: o.driver.name,
          phone: o.driver.phone,
          plate: o.driver.vehicles?.[0]?.plate ?? "",
          vehicle: o.driver.vehicles?.[0]?.name ?? "",
        }
      : undefined,
  };
}

// ---------- Real API implementation ----------

export const realApi: ApiClient = {
  async login(usernameOrPhone, password): Promise<LoginResult> {
    const res = await request<LoginResult>("/auth/login", {
      method: "POST",
      body: { usernameOrPhone, password },
      auth: false,
    });
    saveAuth(res.account, res.token);
    return res;
  },

  async register(input: RegisterInput): Promise<LoginResult> {
    const res = await request<LoginResult>("/auth/register", {
      method: "POST",
      body: input,
      auth: false,
    });
    saveAuth(res.account, res.token);
    return res;
  },

  async me() {
    const res = await request<{ account: import("./types").Account }>("/auth/me");
    return res.account;
  },

  async quote(input: QuoteInput): Promise<QuoteView> {
    const res = await request<{ quote: BackendQuote }>("/pricing/quote", { method: "POST", body: input });
    const q = res.quote;
    return {
      source: q.source,
      quoteStatus: q.quoteStatus,
      priceTransport: q.priceTransport,
      waitingFee: q.waitingFee,
      extraFee: q.extraFee,
      totalAmount: q.totalAmount,
      roundedTo: q.roundedTo,
      roundingMode: q.roundingMode,
    };
  },

  async getConfig(): Promise<PricingConfigView> {
    const res = await request<{ config: BackendPricingConfig }>("/pricing/config");
    const c = res.config;
    return {
      roundingUnit: c.rounding_unit,
      roundingMode: c.rounding_mode,
      waitingFee: c.waiting_fee,
      roundTripPricing: c.round_trip_pricing,
      kmMethod: c.km_method,
      autoPricedVehicleTypes: c.auto_priced_vehicle_types,
      advanceBookingDays: c.advance_booking_days,
    };
  },

  async createOrder(input: CreateOrderInput): Promise<OrderView> {
    const res = await request<{ order: BackendOrder }>("/orders", { method: "POST", body: input });
    return toOrderView(res.order);
  },

  async listOrders(q?: { status?: string; service?: string }): Promise<OrderView[]> {
    const params = new URLSearchParams();
    if (q?.status) params.set("status", q.status);
    if (q?.service) params.set("service", q.service);
    const qs = params.toString();
    const res = await request<{ orders: BackendOrder[] }>(`/orders${qs ? `?${qs}` : ""}`);
    return (res.orders ?? []).map(toOrderView);
  },

  async getOrder(id: string): Promise<OrderView | null> {
    const res = await request<{ order: BackendOrder }>(`/orders/${encodeURIComponent(id)}`);
    return res.order ? toOrderView(res.order) : null;
  },
};

// ---------- Facade: main path = fetch thật; mock khi VITE_API_MODE="mock" ----------

export const api: ApiClient = API_MODE === "mock" ? mockApi : realApi;
