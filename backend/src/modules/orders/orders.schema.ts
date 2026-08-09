import { z } from "zod";

// ---------------------------------------------------------------------------
// Booking & Trip — tạo đơn, chuyển trạng thái, báo giá thủ công.
// Quy tắc nghiệp vụ: ≤3 điểm đến, đặt trước ≤7 ngày (advance_booking_days trong
// PriceConfig), sân bay → bắt buộc mã chuyến bay, bao xe 2 chiều → chờ 1/2/4h.
// ---------------------------------------------------------------------------

const DEST_MAX = 4; // điểm đón (seq 0) + tối đa 3 điểm đến

export const destinationSchema = z.object({
  address: z.string().min(1, "Địa chỉ bắt buộc").max(300),
  placeId: z.string().min(1).max(200).optional().nullable(),
  lat: z.number().min(-90).max(90).optional().nullable(),
  lng: z.number().min(-180).max(180).optional().nullable(),
  isAirport: z.boolean().default(false),
});

export const createOrderSchema = z
  .object({
    service: z.enum(["DAT_XE", "BAO_XE", "XE_GHEP", "GUI_HANG"]),
    tripType: z.enum(["ONE_WAY", "ROUND_TRIP"]).default("ONE_WAY"),
    vehicleType: z.enum(["CHO5", "CHO7", "CARNIVAL", "CHO16", "CHO29", "CHO45", "BAN_TAI"]),
    customerType: z.enum(["NORMAL", "INVOICE"]).default("NORMAL"),
    langOfOrder: z.enum(["VI", "ZH"]).optional(),

    // Thời gian đón: đặt lịch (scheduledAt) hoặc đón sớm 0-15/30 phút (pickupSoonMin).
    scheduledAt: z.string().datetime({ offset: true }).optional().nullable(),
    pickupSoonMin: z.union([z.literal(15), z.literal(30)]).optional().nullable(),
    waitHours: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional().nullable(),

    // Hành trình: seq 0 = điểm đón, tiếp theo là điểm đến (≤3).
    destinations: z.array(destinationSchema).min(2, "Cần điểm đón và ít nhất 1 điểm đến"),

    // Tuyến (từ Google Maps phía client — optional, dùng cho tính giá km).
    distanceKm: z.number().positive().optional().nullable(),
    durationMin: z.number().int().positive().optional().nullable(),
    polyline: z.string().max(10000).optional().nullable(),

    // Khách đi xe (khách Việt không có tài khoản — lưu theo đơn, §5.3).
    passengerName: z.string().max(120).optional().nullable(),
    passengerPhone: z.string().min(8).max(20).optional().nullable(),
    pickupNote: z.string().max(500).optional().nullable(),
    flightCode: z.string().max(20).optional().nullable(),

    // Thu hộ CTV (§10) — chỉ CTV Việt Nam.
    thuHoAmount: z.number().int().nonnegative().optional().nullable(),
    note: z.string().max(1000).optional().nullable(),
  })
  .superRefine((d, ctx) => {
    // ≤3 điểm đến.
    if (d.destinations.length > DEST_MAX) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Tối đa ${DEST_MAX - 1} điểm đến`,
        path: ["destinations"],
      });
    }
    // Sân bay → bắt buộc mã chuyến bay (§4.4).
    if (d.destinations.some((x) => x.isAirport) && !d.flightCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Điểm sân bay phải kèm mã chuyến bay (flightCode)",
        path: ["flightCode"],
      });
    }
    // Chọn một trong hai hình thức thời gian, không cả hai.
    if (d.scheduledAt && d.pickupSoonMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Chỉ chọn 1 trong 2: đặt lịch (scheduledAt) hoặc đón sớm (pickupSoonMin)",
        path: ["scheduledAt"],
      });
    }
    // Bao xe 2 chiều → bắt buộc chọn gói chờ 1/2/4h (§7.2).
    if (d.service === "BAO_XE" && d.tripType === "ROUND_TRIP" && !d.waitHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Bao xe 2 chiều bắt buộc chọn gói chờ: 1, 2 hoặc 4 giờ",
        path: ["waitHours"],
      });
    }
    // waitHours chỉ dùng cho bao xe.
    if (d.waitHours && d.service !== "BAO_XE") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "waitHours chỉ áp dụng cho dịch vụ bao xe (BAO_XE)",
        path: ["waitHours"],
      });
    }
  });

export const transitionSchema = z.object({
  toStatus: z.enum([
    "PENDING",
    "ACCEPTED",
    "DRIVER_ASSIGNED",
    "DRIVER_ON_THE_WAY",
    "DRIVER_ARRIVED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
  note: z.string().max(500).optional().nullable(),
});

export const manualPriceSchema = z.object({
  priceTransport: z.number().int().nonnegative(),
  waitingFee: z.number().int().nonnegative().default(0),
  extraFee: z.number().int().nonnegative().default(0),
  note: z.string().max(500).optional().nullable(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type TransitionInput = z.infer<typeof transitionSchema>;
export type ManualPriceInput = z.infer<typeof manualPriceSchema>;
