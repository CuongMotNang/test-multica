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
    { key: "waiting_fee", value: { h1: null, h2: null, h4: null, overtime: null }, description: "§25.7 Phí chờ 1/2/4h + phụ phí vượt giờ — CẦN KHÁCH CHỐT" },
    { key: "round_trip_pricing", value: "SUM", description: "§25.6 SUM (đi+về+chờ) | PACKAGE (giá gói) — CẦN KHÁCH CHỐT" },
    { key: "commission_on_extra_fee", value: false, description: "§25.9 Phí chờ/phát sinh có tính hoa hồng không — CẦN KHÁCH CHỐT" },
    { key: "zh_invoice_enabled", value: false, description: "§25.10 Bản Trung Quốc có áp dụng khách hóa đơn không — CẦN KHÁCH CHỐT" },
    { key: "advance_booking_days", value: 7, description: "Đặt trước tối đa (ngày)" },
    { key: "service_areas", value: ["mien_bac", "thanh_hoa", "nghe_an"], description: "Khu vực phục vụ" },
  ];

  for (const c of configs) {
    await prisma.priceConfig.upsert({
      where: { key: c.key },
      update: { value: c.value as object, description: c.description },
      create: { key: c.key, value: c.value as object, description: c.description },
    });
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
