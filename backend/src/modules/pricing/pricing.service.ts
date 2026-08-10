import type {
  KmRate,
  PriceConfig,
  QuoteStatus,
  RoutePrice,
  ServiceType,
  TripType,
  VehicleType,
} from "@prisma/client";
import { prisma } from "../../lib/prisma";

// ---------------------------------------------------------------------------
// Pricing & Quote engine.
// All §25 parameters come from PriceConfig / RoutePrice / KmRate — NEVER hardcoded.
// Priority (§9.1): RoutePrice (tuyến cố định) → KmRate (theo khoảng km) → MANUAL.
// ---------------------------------------------------------------------------

export type PriceSource = "ROUTE" | "KM" | "MANUAL";

export interface QuoteInput {
  service: ServiceType;
  tripType: TripType;
  vehicleType: VehicleType;
  waitHours?: number | null;
  fromLabel?: string | null;
  toLabel?: string | null;
  fromPlaceId?: string | null;
  toPlaceId?: string | null;
  distanceKm?: number | null;
  durationMin?: number | null;
  extraFee?: number | null;
}

export interface QuoteResult {
  source: PriceSource;
  quoteStatus: QuoteStatus;
  priceTransport: number;
  waitingFee: number;
  extraFee: number;
  totalAmount: number;
  roundedTo: number;
  roundingMode: string;
  breakdown: Record<string, unknown>;
}

interface PricingConfigMap {
  roundingUnit: number;
  roundingMode: "NEAREST" | "UP";
  waitingFee: { h1?: number | null; h2?: number | null; h4?: number | null; overtime?: number | null };
  roundTripPricing: "SUM" | "PACKAGE";
  kmMethod: "TIERED" | "LAST_TIER";
  autoPricedVehicleTypes: VehicleType[];
  advanceBookingDays: number;
}

const DEFAULT_CONFIG: PricingConfigMap = {
  roundingUnit: 10000,
  roundingMode: "NEAREST",
  waitingFee: {},
  roundTripPricing: "SUM",
  kmMethod: "TIERED",
  autoPricedVehicleTypes: ["CHO5", "CHO7"],
  advanceBookingDays: 7,
};

// --------------------------- config loading --------------------------------

/** Load latest active PriceConfig per key (effectiveFrom <= now). */
export async function loadPriceConfig(): Promise<Record<string, unknown>> {
  const rows = await prisma.priceConfig.findMany({
    where: { active: true, effectiveFrom: { lte: new Date() } },
    orderBy: [{ key: "asc" }, { effectiveFrom: "desc" }],
  });
  const map: Record<string, unknown> = {};
  for (const row of rows) {
    if (!(row.key in map)) map[row.key] = row.value; // first (latest effectiveFrom) wins
  }
  return map;
}

export function parseConfig(raw: Record<string, unknown>): PricingConfigMap {
  const unit = raw.rounding_unit;
  const mode = raw.rounding_mode;
  const wf = raw.waiting_fee;
  const rtp = raw.round_trip_pricing;
  const km = raw.km_method;
  const auto = raw.auto_priced_vehicle_types;
  const adv = raw.advance_booking_days;
  return {
    roundingUnit: typeof unit === "number" && unit > 0 ? unit : DEFAULT_CONFIG.roundingUnit,
    roundingMode: mode === "UP" ? "UP" : "NEAREST",
    waitingFee:
      wf && typeof wf === "object"
        ? {
            h1: (wf as Record<string, unknown>).h1 as number | null | undefined,
            h2: (wf as Record<string, unknown>).h2 as number | null | undefined,
            h4: (wf as Record<string, unknown>).h4 as number | null | undefined,
            overtime: (wf as Record<string, unknown>).overtime as number | null | undefined,
          }
        : DEFAULT_CONFIG.waitingFee,
    roundTripPricing: rtp === "PACKAGE" ? "PACKAGE" : "SUM",
    kmMethod: km === "LAST_TIER" ? "LAST_TIER" : "TIERED",
    autoPricedVehicleTypes:
      Array.isArray(auto) && auto.length > 0
        ? (auto as VehicleType[])
        : DEFAULT_CONFIG.autoPricedVehicleTypes,
    advanceBookingDays: typeof adv === "number" && adv > 0 ? adv : DEFAULT_CONFIG.advanceBookingDays,
  };
}

// --------------------------- pure pricing math -----------------------------

function normalizeLabel(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Find a matching RoutePrice: placeId exact match preferred, then label match. */
export function findRoutePrice(
  routes: RoutePrice[],
  input: QuoteInput,
): RoutePrice | null {
  const fromLabel = input.fromLabel ? normalizeLabel(input.fromLabel) : null;
  const toLabel = input.toLabel ? normalizeLabel(input.toLabel) : null;
  const byPlace =
    input.fromPlaceId && input.toPlaceId
      ? routes.find(
          (r) => r.fromPlaceId === input.fromPlaceId && r.toPlaceId === input.toPlaceId,
        )
      : null;
  if (byPlace) return byPlace;
  if (fromLabel && toLabel) {
    const byLabel = routes.find(
      (r) =>
        normalizeLabel(r.fromLabel) === fromLabel && normalizeLabel(r.toLabel) === toLabel,
    );
    if (byLabel) return byLabel;
    // Tuyến một chiều áp dụng cho cả hai chiều (A→B dùng cho B→A) nếu có cấu hình.
    const reversed = routes.find(
      (r) =>
        normalizeLabel(r.fromLabel) === toLabel && normalizeLabel(r.toLabel) === fromLabel,
    );
    return reversed ?? null;
  }
  return null;
}

export function applyKmTiers(
  kmRates: KmRate[],
  distanceKm: number,
  method: "TIERED" | "LAST_TIER",
): { raw: number; minPrice: number; usedTiers: number[] } {
  const sorted = [...kmRates].sort((a, b) => a.fromKm - b.fromKm);
  if (sorted.length === 0) return { raw: 0, minPrice: 0, usedTiers: [] };
  const last = sorted[sorted.length - 1];
  const minPrice = last.minPrice ?? 0;

  if (method === "LAST_TIER") {
    const raw = Math.round(distanceKm * last.pricePerKm);
    return { raw, minPrice, usedTiers: sorted.map((t) => t.pricePerKm) };
  }
  // TIERED (lũy tiến): tính từng khoảng theo đơn giá riêng.
  let raw = 0;
  let cursor = 0;
  const used: number[] = [];
  for (const tier of sorted) {
    const upper = tier.toKm ?? Infinity;
    if (distanceKm <= cursor) break;
    const seg = Math.min(distanceKm, upper) - cursor;
    if (seg > 0) {
      raw += Math.round(seg * tier.pricePerKm);
      used.push(tier.pricePerKm);
      cursor = Math.min(distanceKm, upper);
    }
  }
  return { raw, minPrice, usedTiers: used };
}

export function roundVnd(amount: number, unit: number, mode: "NEAREST" | "UP"): number {
  if (unit <= 1) return Math.round(amount);
  const q = amount / unit;
  return mode === "UP" ? Math.ceil(q) * unit : Math.round(q) * unit;
}

function waitingFeeForHours(
  cfg: PricingConfigMap,
  waitHours: number | null | undefined,
): number {
  if (!waitHours) return 0;
  const v =
    waitHours === 1 ? cfg.waitingFee.h1 : waitHours === 2 ? cfg.waitingFee.h2 : waitHours === 4 ? cfg.waitingFee.h4 : null;
  return typeof v === "number" ? v : 0;
}

/**
 * Pure quote computation. `autoPriced` (5/7 chỗ theo config) → AUTO_PRICED khi có
 * cấu hình giá; mọi loại xe khác → WAITING_QUOTE (điều phối báo giá thủ công).
 */
export function computeQuote(
  input: QuoteInput,
  cfg: PricingConfigMap,
  routePrices: RoutePrice[],
  kmRates: KmRate[],
): QuoteResult {
  const canAutoPrice = cfg.autoPricedVehicleTypes.includes(input.vehicleType);
  const extra = roundVnd(input.extraFee && input.extraFee > 0 ? input.extraFee : 0, cfg.roundingUnit, cfg.roundingMode);

  if (!canAutoPrice) {
    return {
      source: "MANUAL",
      quoteStatus: "WAITING_QUOTE",
      priceTransport: 0,
      waitingFee: 0,
      extraFee: extra,
      totalAmount: extra,
      roundedTo: cfg.roundingUnit,
      roundingMode: cfg.roundingMode,
      breakdown: {
        reason: `Loại xe ${input.vehicleType} chưa cấu hình giá tự động — điều phối viên báo giá`,
        config_auto_priced: cfg.autoPricedVehicleTypes,
      },
    };
  }

  // Lọc bảng giá theo dịch vụ + loại xe.
  const routes = routePrices.filter(
    (r) => r.service === input.service && r.vehicleType === input.vehicleType && r.active,
  );
  const rates = kmRates.filter(
    (r) => r.vehicleType === input.vehicleType && r.active,
  );

  const breakdown: Record<string, unknown> = { service: input.service, vehicleType: input.vehicleType };
  let source: PriceSource = "MANUAL";
  let transportRaw = 0;
  let waitingRaw = 0;
  let matchedRoute: RoutePrice | null = null;

  // 1) Tuyến cố định.
  const oneWayRoutes = routes.filter((r) => r.tripType === "ONE_WAY");
  const roundTripRoutes = routes.filter((r) => r.tripType === "ROUND_TRIP");
  const wantRoundTrip = input.tripType === "ROUND_TRIP";

  if (wantRoundTrip && cfg.roundTripPricing === "PACKAGE") {
    // Khớp tuyến (from/to + đảo chiều) TRƯỚC, rồi mới lọc theo waitHours.
    // Không khớp tuyến ⇒ rơi về KM/MANUAL — không chọn gói của tuyến khác.
    const packageCandidates = input.waitHours
      ? [
          ...roundTripRoutes.filter((r) => r.waitHours === input.waitHours),
          ...roundTripRoutes.filter((r) => r.waitHours == null),
        ]
      : roundTripRoutes;
    const routeMatch = findRoutePrice(packageCandidates, input);
    if (routeMatch) {
      matchedRoute = routeMatch;
      source = "ROUTE";
      transportRaw = routeMatch.price; // giá gói đã gồm chờ
      breakdown.route = { from: routeMatch.fromLabel, to: routeMatch.toLabel, package: true, waitHours: routeMatch.waitHours };
    }
  }

  if (!matchedRoute) {
    matchedRoute = findRoutePrice(oneWayRoutes, input);
    if (matchedRoute) {
      source = "ROUTE";
      if (wantRoundTrip && cfg.roundTripPricing === "SUM") {
        // Giá 2 chiều = lượt đi + lượt về + phí chờ (§9.4 SUM)
        transportRaw = matchedRoute.price * 2;
        waitingRaw = waitingFeeForHours(cfg, input.waitHours);
        breakdown.route = { from: matchedRoute.fromLabel, to: matchedRoute.toLabel, oneWay: matchedRoute.price, formula: "SUM" };
      } else {
        transportRaw = matchedRoute.price;
        breakdown.route = { from: matchedRoute.fromLabel, to: matchedRoute.toLabel, oneWay: matchedRoute.price };
      }
    }
  }

  // 2) Theo khoảng km — chỉ khi chưa có tuyến và có tổng km.
  if (!matchedRoute) {
    if (input.distanceKm != null && input.distanceKm > 0 && rates.length > 0) {
      const km = applyKmTiers(rates, input.distanceKm, cfg.kmMethod);
      if (km.usedTiers.length > 0) {
        source = "KM";
        transportRaw = Math.max(km.raw, km.minPrice);
        waitingRaw = waitingFeeForHours(cfg, input.waitHours);
        breakdown.km = { distanceKm: input.distanceKm, method: cfg.kmMethod, raw: km.raw, minPrice: km.minPrice, usedTiers: km.usedTiers };
      } else {
        source = "MANUAL";
        breakdown.reason = "Chưa có bảng giá km cho loại xe này";
      }
    } else {
      source = "MANUAL";
      breakdown.reason = "Chưa có giá tuyến cố định và thiếu khoảng cách (km) để tính giá";
    }
  }

  if (source === "MANUAL") {
    return {
      source,
      quoteStatus: "WAITING_QUOTE",
      priceTransport: 0,
      waitingFee: 0,
      extraFee: extra,
      totalAmount: extra,
      roundedTo: cfg.roundingUnit,
      roundingMode: cfg.roundingMode,
      breakdown,
    };
  }

  // 3) Làm tròn từng thành phần nhất quán — tổng = tổng các thành phần (§9.5).
  const transport = roundVnd(transportRaw, cfg.roundingUnit, cfg.roundingMode);
  const waiting = roundVnd(waitingRaw, cfg.roundingUnit, cfg.roundingMode);
  const total = transport + waiting + extra;

  breakdown.raw = { transportRaw, waitingRaw, extraFee: input.extraFee ?? 0 };
  breakdown.rounding = { unit: cfg.roundingUnit, mode: cfg.roundingMode };

  return {
    source,
    quoteStatus: "AUTO_PRICED",
    priceTransport: transport,
    waitingFee: waiting,
    extraFee: extra,
    totalAmount: total,
    roundedTo: cfg.roundingUnit,
    roundingMode: cfg.roundingMode,
    breakdown,
  };
}

// --------------------------- DB-backed facade ------------------------------

export async function quoteFromDb(input: QuoteInput): Promise<QuoteResult> {
  const [cfgRaw, routePrices, kmRates] = await Promise.all([
    loadPriceConfig(),
    prisma.routePrice.findMany({ where: { active: true } }),
    prisma.kmRate.findMany({ where: { active: true } }),
  ]);
  return computeQuote(input, parseConfig(cfgRaw), routePrices, kmRates);
}

export { DEFAULT_CONFIG, parseConfig as parsePriceConfig };
