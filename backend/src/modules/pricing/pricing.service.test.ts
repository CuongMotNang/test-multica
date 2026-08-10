import { test } from "node:test";
import assert from "node:assert/strict";
import type { KmRate, RoutePrice } from "@prisma/client";
import {
  applyKmTiers,
  computeQuote,
  findRoutePrice,
  parseConfig,
  roundVnd,
} from "./pricing.service";

const cfg = parseConfig({
  rounding_unit: 10000,
  rounding_mode: "NEAREST",
  waiting_fee: { h1: 100000, h2: 200000, h4: 400000, overtime: 150000 },
  round_trip_pricing: "SUM",
  km_method: "TIERED",
  auto_priced_vehicle_types: ["CHO5", "CHO7"],
  advance_booking_days: 7,
});

function mkRoute(data: Partial<RoutePrice> & { fromLabel: string; toLabel: string }): RoutePrice {
  return {
    id: data.id ?? `r_${data.fromLabel}_${data.toLabel}`,
    fromLabel: data.fromLabel,
    toLabel: data.toLabel,
    fromPlaceId: data.fromPlaceId ?? null,
    toPlaceId: data.toPlaceId ?? null,
    vehicleType: data.vehicleType ?? "CHO5",
    service: data.service ?? "DAT_XE",
    tripType: data.tripType ?? "ONE_WAY",
    waitHours: data.waitHours ?? null,
    price: data.price ?? 0,
    active: data.active ?? true,
    effectiveFrom: data.effectiveFrom ?? new Date("2020-01-01"),
  };
}

const routes: RoutePrice[] = [
  mkRoute({ fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", vehicleType: "CHO5", service: "DAT_XE", price: 450000 }),
  mkRoute({ fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", vehicleType: "CHO7", service: "DAT_XE", price: 500000 }),
  mkRoute({ fromLabel: "Hà Nội", toLabel: "Ninh Bình", vehicleType: "CHO5", service: "BAO_XE", tripType: "ROUND_TRIP", waitHours: 2, price: 2600000 }),
  mkRoute({ fromLabel: "Hà Nội", toLabel: "Hạ Long", vehicleType: "CHO5", service: "BAO_XE", tripType: "ROUND_TRIP", waitHours: 4, price: 3200000 }),
];

const kmRates: KmRate[] = [
  { id: "k1", vehicleType: "CHO5", fromKm: 0, toKm: 10, pricePerKm: 15000, minPrice: 150000, active: true },
  { id: "k2", vehicleType: "CHO5", fromKm: 10, toKm: 30, pricePerKm: 13000, minPrice: 150000, active: true },
  { id: "k3", vehicleType: "CHO5", fromKm: 30, toKm: null, pricePerKm: 11000, minPrice: 150000, active: true },
];

test("route fixed price", () => {
  const q = computeQuote(
    { service: "DAT_XE", tripType: "ONE_WAY", vehicleType: "CHO5", fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội" },
    cfg, routes, kmRates,
  );
  assert.equal(q.source, "ROUTE");
  assert.equal(q.quoteStatus, "AUTO_PRICED");
  assert.equal(q.priceTransport, 450000);
});

test("km tiered 25km", () => {
  const q = computeQuote(
    { service: "DAT_XE", tripType: "ONE_WAY", vehicleType: "CHO5", fromLabel: "A", toLabel: "B", distanceKm: 25 },
    cfg, routes, kmRates,
  );
  assert.equal(q.source, "KM");
  assert.equal(q.priceTransport, 350000);
});

test("roundtrip SUM = đi + về + phí chờ", () => {
  const q = computeQuote(
    { service: "DAT_XE", tripType: "ROUND_TRIP", vehicleType: "CHO5", fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", waitHours: 2 },
    cfg, routes, kmRates,
  );
  assert.equal(q.source, "ROUTE");
  assert.equal(q.priceTransport, 900000);
  assert.equal(q.waitingFee, 200000);
  assert.equal(q.totalAmount, 1100000);
});

test("roundtrip PACKAGE khớp tuyến + waitHours", () => {
  const cfgP = parseConfig({ ...cfg, round_trip_pricing: "PACKAGE" });
  const q = computeQuote(
    { service: "BAO_XE", tripType: "ROUND_TRIP", vehicleType: "CHO5", fromLabel: "Hà Nội", toLabel: "Ninh Bình", waitHours: 2 },
    cfgP, routes, kmRates,
  );
  assert.equal(q.source, "ROUTE");
  assert.equal(q.priceTransport, 2600000);
  assert.equal(q.waitingFee, 0);
});

test("roundtrip PACKAGE không khớp tuyến → rơi về KM (không lấy gói tuyến khác)", () => {
  const cfgP = parseConfig({ ...cfg, round_trip_pricing: "PACKAGE" });
  const q = computeQuote(
    { service: "BAO_XE", tripType: "ROUND_TRIP", vehicleType: "CHO5", fromLabel: "Cầu Giấy", toLabel: "Mỹ Đình", waitHours: 2, distanceKm: 25 },
    cfgP, routes, kmRates,
  );
  assert.equal(q.source, "KM");
  assert.equal(q.priceTransport, 350000);
  assert.notEqual(q.priceTransport, 2600000);
});

test("roundtrip PACKAGE đảo chiều tuyến", () => {
  const cfgP = parseConfig({ ...cfg, round_trip_pricing: "PACKAGE" });
  const q = computeQuote(
    { service: "BAO_XE", tripType: "ROUND_TRIP", vehicleType: "CHO5", fromLabel: "Ninh Bình", toLabel: "Hà Nội", waitHours: 2 },
    cfgP, routes, kmRates,
  );
  assert.equal(q.source, "ROUTE");
  assert.equal(q.priceTransport, 2600000);
});

test("non-5/7 vehicle → WAITING_QUOTE", () => {
  const q = computeQuote(
    { service: "DAT_XE", tripType: "ONE_WAY", vehicleType: "CHO16", fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", distanceKm: 25 },
    cfg, routes, kmRates,
  );
  assert.equal(q.quoteStatus, "WAITING_QUOTE");
  assert.equal(q.priceTransport, 0);
});

test("no config → MANUAL WAITING_QUOTE", () => {
  const q = computeQuote(
    { service: "DAT_XE", tripType: "ONE_WAY", vehicleType: "CHO5", fromLabel: "X", toLabel: "Y" },
    cfg, [], [],
  );
  assert.equal(q.source, "MANUAL");
  assert.equal(q.quoteStatus, "WAITING_QUOTE");
});

test("line items cộng ra đúng totalAmount", () => {
  const q = computeQuote(
    { service: "DAT_XE", tripType: "ROUND_TRIP", vehicleType: "CHO5", fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", waitHours: 2, extraFee: 12345 },
    cfg, routes, kmRates,
  );
  assert.equal(q.priceTransport + q.waitingFee + q.extraFee, q.totalAmount);
});

test("rounding NEAREST / UP", () => {
  assert.equal(roundVnd(345000, 10000, "UP"), 350000);
  assert.equal(roundVnd(345000, 10000, "NEAREST"), 350000);
  assert.equal(roundVnd(341000, 10000, "NEAREST"), 340000);
});

test("km tiers TIERED vs LAST_TIER", () => {
  assert.equal(applyKmTiers(kmRates, 25, "TIERED").raw, 345000);
  assert.equal(applyKmTiers(kmRates, 25, "LAST_TIER").raw, 275000);
});

test("reversed route match", () => {
  const r = findRoutePrice(routes, {
    service: "DAT_XE", tripType: "ONE_WAY", vehicleType: "CHO5",
    fromLabel: "Hà Nội", toLabel: "Sân bay Nội Bài",
  });
  assert.equal(r?.price, 450000);
});