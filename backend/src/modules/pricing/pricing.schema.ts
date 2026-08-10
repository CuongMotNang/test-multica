import { z } from "zod";

// Tra cứu giá / báo giá — không tạo đơn.
export const quoteRequestSchema = z.object({
  service: z.enum(["DAT_XE", "BAO_XE", "XE_GHEP", "GUI_HANG"]),
  tripType: z.enum(["ONE_WAY", "ROUND_TRIP"]).default("ONE_WAY"),
  vehicleType: z.enum(["CHO5", "CHO7", "CARNIVAL", "CHO16", "CHO29", "CHO45", "BAN_TAI"]),
  waitHours: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional().nullable(),
  fromLabel: z.string().min(1).optional().nullable(),
  toLabel: z.string().min(1).optional().nullable(),
  fromPlaceId: z.string().min(1).optional().nullable(),
  toPlaceId: z.string().min(1).optional().nullable(),
  distanceKm: z.number().positive().optional().nullable(),
  durationMin: z.number().int().positive().optional().nullable(),
  extraFee: z.number().int().nonnegative().optional().nullable(),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;
