import { Router, type Response } from "express";
import { ZodError } from "zod";
import { quoteRequestSchema } from "./pricing.schema";
import { quoteFromDb, loadPriceConfig, parseConfig } from "./pricing.service";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../lib/errors";

export const pricingRouter = Router();

pricingRouter.use(requireAuth);

/** POST /api/pricing/quote — tính giá (hoặc trả WAITING_QUOTE) theo cấu hình. */
pricingRouter.post("/quote", async (req, res) => {
  try {
    const input = quoteRequestSchema.parse(req.body);
    const quote = await quoteFromDb(input);
    return res.json({ quote });
  } catch (err) {
    return handleError(err, res);
  }
});

/** GET /api/pricing/config — cấu hình giá hiện hành cho UI (chỉ đọc). */
pricingRouter.get("/config", async (_req, res) => {
  try {
    const raw = await loadPriceConfig();
    const cfg = parseConfig(raw);
    const expose = {
      rounding_unit: cfg.roundingUnit,
      rounding_mode: cfg.roundingMode,
      waiting_fee: cfg.waitingFee,
      round_trip_pricing: cfg.roundTripPricing,
      km_method: cfg.kmMethod,
      auto_priced_vehicle_types: cfg.autoPricedVehicleTypes,
      advance_booking_days: cfg.advanceBookingDays,
    };
    return res.json({ config: expose });
  } catch (err) {
    return handleError(err, res);
  }
});

function handleError(err: unknown, res: Response) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "VALIDATION", issues: err.issues });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: "INTERNAL", message: "Lỗi hệ thống" });
}
