// Seed §25 "cần chốt" parameters as CONFIG (not hardcoded in code).
// Values here are placeholders/defaults; the customer confirms the real numbers.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const configs: { key: string; value: unknown; description: string }[] = [
    { key: "km_method", value: "TIERED", description: "§25.3 Cách tính km: TIERED (lũy tiến) | LAST_TIER (toàn bộ theo mức cuối) — CẦN KHÁCH CHỐT" },
    { key: "rounding_unit", value: 10000, description: "§25.5 Đơn vị làm tròn (VND)" },
    { key: "rounding_mode", value: "NEAREST", description: "§25.5 NEAREST | UP — CẦN KHÁCH CHỐT" },
    { key: "commission_rate_bps", value: 1000, description: "Hoa hồng CTV mặc định 10% (1000 bps) — cấu hình" },
    { key: "thuho_limit_bps", value: null, description: "§25.8 Giới hạn thu hộ tối đa (bps trên giá chuyến); null = không giới hạn — CẦN KHÁCH CHỐT" },
    { key: "waiting_fee", value: { h1: 100000, h2: 200000, h4: 400000, overtime: 150000 }, description: "§25.7 Phí chờ 1/2/4h (VND) + phụ phí vượt giờ/giờ — CẦN KHÁCH CHỐT" },
    { key: "round_trip_pricing", value: "SUM", description: "§25.6 SUM (đi+về+chờ) | PACKAGE (giá gói) — CẦN KHÁCH CHỐT" },
    { key: "commission_on_extra_fee", value: false, description: "§25.9 Phí chờ/phát sinh có tính hoa hồng không — CẦN KHÁCH CHỐT" },
    { key: "zh_invoice_enabled", value: false, description: "§25.10 Bản Trung Quốc có áp dụng khách hóa đơn không — CẦN KHÁCH CHỐT" },
    { key: "advance_booking_days", value: 7, description: "Đặt trước tối đa (ngày)" },
    { key: "service_areas", value: ["mien_bac", "thanh_hoa", "nghe_an"], description: "Khu vực phục vụ" },
    { key: "auto_priced_vehicle_types", value: ["CHO5", "CHO7"], description: "§4.5 Loại xe được tự động tính giá; còn lại chờ điều phối báo giá" },
  ];

  for (const c of configs) {
    await prisma.priceConfig.upsert({
      where: { key: c.key },
      update: { value: c.value as object, description: c.description },
      create: { key: c.key, value: c.value as object, description: c.description },
    });
  }

  // Mẫu bảng giá tuyến cố định (điều phối viên quản lý qua admin; placeholder để demo).
  const routePrices: {
    fromLabel: string; toLabel: string; vehicleType: "CHO5" | "CHO7";
    service: "DAT_XE" | "BAO_XE"; tripType: "ONE_WAY" | "ROUND_TRIP"; waitHours?: number; price: number;
  }[] = [
    { fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", vehicleType: "CHO5", service: "DAT_XE", tripType: "ONE_WAY", price: 450000 },
    { fromLabel: "Sân bay Nội Bài", toLabel: "Hà Nội", vehicleType: "CHO7", service: "DAT_XE", tripType: "ONE_WAY", price: 500000 },
    { fromLabel: "Hà Nội", toLabel: "Hạ Long", vehicleType: "CHO5", service: "DAT_XE", tripType: "ONE_WAY", price: 1200000 },
    { fromLabel: "Hà Nội", toLabel: "Hạ Long", vehicleType: "CHO7", service: "DAT_XE", tripType: "ONE_WAY", price: 1400000 },
    { fromLabel: "Hà Nội", toLabel: "Ninh Bình", vehicleType: "CHO5", service: "BAO_XE", tripType: "ROUND_TRIP", waitHours: 2, price: 2600000 },
    { fromLabel: "Hà Nội", toLabel: "Ninh Bình", vehicleType: "CHO7", service: "BAO_XE", tripType: "ROUND_TRIP", waitHours: 2, price: 2900000 },
  ];
  for (const r of routePrices) {
    await prisma.routePrice.create({ data: r });
  }

  // Mẫu bảng giá theo khoảng km (lũy tiến) cho 5/7 chỗ.
  const kmRates: {
    vehicleType: "CHO5" | "CHO7"; fromKm: number; toKm?: number; pricePerKm: number; minPrice: number;
  }[] = [
    { vehicleType: "CHO5", fromKm: 0, toKm: 10, pricePerKm: 15000, minPrice: 150000 },
    { vehicleType: "CHO5", fromKm: 10, toKm: 30, pricePerKm: 13000, minPrice: 150000 },
    { vehicleType: "CHO5", fromKm: 30, pricePerKm: 11000, minPrice: 150000 },
    { vehicleType: "CHO7", fromKm: 0, toKm: 10, pricePerKm: 17000, minPrice: 170000 },
    { vehicleType: "CHO7", fromKm: 10, toKm: 30, pricePerKm: 15000, minPrice: 170000 },
    { vehicleType: "CHO7", fromKm: 30, pricePerKm: 13000, minPrice: 170000 },
  ];
  for (const r of kmRates) {
    await prisma.kmRate.create({ data: r });
  }

  const support = await prisma.supportConfig.findFirst();
  if (!support) {
    await prisma.supportConfig.create({
      data: {
        hotline: "0909 111 222",
        wechatId: "xechung_support",
        supportHours: "08:00 - 22:00",
        channelsEnabled: { hotline: true, wechat: true },
      },
    });
  }

  console.log("Seeded PriceConfig (§25 as config) + SupportConfig.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
