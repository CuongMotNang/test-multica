import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage, isAuthed, type QuoteView } from "../lib/api";
import { zh } from "./strings";

type ServiceId = "DAT_XE" | "BAO_XE" | "XE_GHEP" | "GUI_HANG";
type VehicleId = (typeof zh.vehicles)[number]["id"];
type TripType = "ONE_WAY" | "ROUND_TRIP";
type TimeKind = "NOW15" | "NOW30" | "SCHEDULE";

interface BookingState {
  service: ServiceId;
  vehicle: VehicleId;
  pickup: string;
  stops: string[];
  tripType: TripType;
  waitHours: 1 | 2 | 4;
  timeKind: TimeKind;
  scheduleAt: string;
  passengerName: string;
  passengerPhone: string;
  note: string;
  flightCode: string;
}

const initial: BookingState = {
  service: "DAT_XE",
  vehicle: "CHO5",
  pickup: "",
  stops: [""],
  tripType: "ONE_WAY",
  waitHours: 1,
  timeKind: "NOW30",
  scheduleAt: "",
  passengerName: "",
  passengerPhone: "",
  note: "",
  flightCode: "",
};

// 5 座/7 座 tự tính giá; còn lại chuyển điều phối báo giá (WAITING_QUOTE).
const AUTO_PRICE: VehicleId[] = ["CHO5", "CHO7"];

/** datetime-local bounds: bây giờ → tối đa 7 ngày (đồng bộ backend advance_booking_days). */
function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function BookingFlow() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [s, setS] = useState<BookingState>(initial);
  const set = <K extends keyof BookingState>(k: K, v: BookingState[K]) => setS((p) => ({ ...p, [k]: v }));

  // Báo giá + submit
  const [quote, setQuote] = useState<QuoteView | null>(null);
  const [quoteState, setQuoteState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdCode, setCreatedCode] = useState("");

  useEffect(() => {
    if (!isAuthed()) nav("/zh/login", { replace: true });
  }, [nav]);

  // Lấy báo giá từ backend khi vào bước xác nhận (hoặc thay đổi tuyến/xe).
  const last = zh.booking.steps.length - 1;
  useEffect(() => {
    if (step !== last) return;
    let cancelled = false;
    setQuoteState("loading");
    api
      .quote({
        service: s.service,
        tripType: s.tripType,
        vehicleType: s.vehicle,
        waitHours: s.tripType === "ROUND_TRIP" ? s.waitHours : null,
        fromLabel: s.pickup.trim(),
        toLabel: s.stops.filter(Boolean).slice(-1)[0]?.trim() ?? null,
      })
      .then((q) => {
        if (cancelled) return;
        setQuote(q);
        setQuoteState("done");
      })
      .catch(() => {
        if (cancelled) return;
        setQuote(null);
        setQuoteState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [step, last, s.service, s.tripType, s.vehicle, s.waitHours, s.pickup, s.stops]);

  const submitOrder = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const order = await api.createOrder({
        service: s.service,
        tripType: s.tripType,
        vehicleType: s.vehicle,
        customerType: "NORMAL",
        scheduledAt: s.timeKind === "SCHEDULE" && s.scheduleAt ? new Date(s.scheduleAt).toISOString() : null,
        pickupSoonMin: s.timeKind === "NOW15" ? 15 : s.timeKind === "NOW30" ? 30 : null,
        waitHours: s.tripType === "ROUND_TRIP" ? s.waitHours : null,
        destinations: [s.pickup.trim(), ...s.stops.map((d) => d.trim()).filter(Boolean)].map((addr) => ({
          address: addr,
          isAirport: /机场|noi bai|nội bài|airport|han/i.test(addr),
        })),
        passengerName: s.passengerName.trim(),
        passengerPhone: s.passengerPhone.trim(),
        flightCode: s.flightCode.trim() || null,
        note: s.note.trim() || null,
      });
      setCreatedCode(order.code);
      setTimeout(() => nav("/zh", { replace: true }), 1200);
    } catch (e) {
      setSubmitError(errorMessage(e));
      setSubmitting(false);
    }
  };

  const isAirport = /机场|noi bai|nội bài|airport/i.test(s.pickup + s.stops.join(" "));
  const bounds = useMemo(() => {
    const now = new Date();
    const max = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return { min: toLocalInput(now), max: toLocalInput(max) };
  }, []);

  const canNext = useMemo(() => {
    if (step === 1) return s.pickup.trim().length > 0 && s.stops.some((d) => d.trim().length > 0);
    if (step === 3) return s.passengerName.trim().length > 0 && s.passengerPhone.trim().length >= 8;
    return true;
  }, [step, s]);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 px-5 py-4">
        <button aria-label={zh.booking.back} className="text-lg" onClick={() => (step === 0 ? nav("/zh") : setStep(step - 1))}>
          ‹
        </button>
        <div>
          <div className="font-display font-bold">{zh.booking.title}</div>
          <div className="text-xs text-muted">
            {step + 1} / {zh.booking.steps.length} · {zh.booking.steps[step]}
          </div>
        </div>
      </header>

      {/* Stepper */}
      <div className="flex items-center gap-1 px-5">
        {zh.booking.steps.map((_, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-pill ${i <= step ? "bg-primary" : "bg-line"}`} />
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {step === 0 && <StepService s={s} set={set} />}
        {step === 1 && <StepRoute s={s} set={set} />}
        {step === 2 && <StepTime s={s} set={set} bounds={bounds} />}
        {step === 3 && <StepPassenger s={s} set={set} isAirport={isAirport} />}
        {step === 4 && <StepConfirm s={s} quote={quote} quoteState={quoteState} createdCode={createdCode} submitError={submitError} />}
      </div>

      <footer className="flex gap-3 border-t border-line px-5 py-4">
        {step > 0 && (
          <button className="btn-ghost flex-1" onClick={() => setStep(step - 1)}>
            {zh.booking.back}
          </button>
        )}
        {step < last ? (
          <button className="btn-primary flex-1" disabled={!canNext} onClick={() => setStep(step + 1)}>
            {zh.booking.next}
          </button>
        ) : (
          <button className="btn-primary flex-1" disabled={submitting || createdCode !== ""} onClick={submitOrder}>
            {createdCode !== "" ? `${zh.booking.submitted} ${createdCode}` : submitting ? zh.booking.submitting : zh.booking.confirm}
          </button>
        )}
      </footer>
    </div>
  );
}

type StepProps = {
  s: BookingState;
  set: <K extends keyof BookingState>(k: K, v: BookingState[K]) => void;
};

function StepService({ s, set }: StepProps) {
  const services: { id: ServiceId; label: string }[] = [
    { id: "DAT_XE", label: zh.home.services.DAT_XE },
    { id: "BAO_XE", label: zh.home.services.BAO_XE },
    { id: "XE_GHEP", label: zh.home.services.XE_GHEP },
    { id: "GUI_HANG", label: zh.home.services.GUI_HANG },
  ];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="label">{zh.booking.service}</div>
        <div className="grid grid-cols-2 gap-3">
          {services.map((it) => (
            <button
              key={it.id}
              onClick={() => set("service", it.id)}
              className={`card px-4 py-4 text-left font-semibold ${s.service === it.id ? "ring-2 ring-primary" : ""}`}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="label">{zh.booking.vehicle}</div>
        <div className="grid grid-cols-2 gap-3">
          {zh.vehicles.map((v) => (
            <button
              key={v.id}
              onClick={() => set("vehicle", v.id)}
              className={`card px-4 py-3 text-left ${s.vehicle === v.id ? "ring-2 ring-primary" : ""}`}
            >
              {v.label}
              {!AUTO_PRICE.includes(v.id) && <span className="ml-1 text-xs text-muted">· 需报价</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepRoute({ s, set }: StepProps) {
  const setStop = (i: number, v: string) => set("stops", s.stops.map((d, idx) => (idx === i ? v : d)));
  const addStop = () => s.stops.length < 3 && set("stops", [...s.stops, ""]);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="label">{zh.booking.pickup}</label>
        <input className="field" value={s.pickup} onChange={(e) => set("pickup", e.target.value)} placeholder="内排机场 (河内)" />
      </div>
      {s.stops.map((d, i) => (
        <div key={i}>
          <label className="label">
            {zh.booking.dropoff} {s.stops.length > 1 ? i + 1 : ""}
          </label>
          <input className="field" value={d} onChange={(e) => setStop(i, e.target.value)} placeholder="河内 (市中心)" />
        </div>
      ))}
      {s.stops.length < 3 && (
        <button className="btn-ghost w-full text-sm" onClick={addStop}>
          + {zh.booking.addStop}
        </button>
      )}
      <div className="card p-4 text-sm">
        <div className="mb-2 text-muted">{zh.booking.distance}</div>
        <div className="grid h-28 place-items-center rounded-2xl border border-dashed border-line text-muted">
          地图 · Google Maps（预留）
        </div>
      </div>
    </div>
  );
}

function StepTime({ s, set, bounds }: StepProps & { bounds: { min: string; max: string } }) {
  const kinds: { id: TimeKind; label: string }[] = [
    { id: "NOW15", label: zh.booking.now15 },
    { id: "NOW30", label: zh.booking.now30 },
    { id: "SCHEDULE", label: zh.booking.schedule },
  ];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="label">{zh.booking.tripType}</div>
        <div className="flex gap-3">
          {(["ONE_WAY", "ROUND_TRIP"] as TripType[]).map((t) => (
            <button
              key={t}
              onClick={() => set("tripType", t)}
              className={`btn-ghost flex-1 ${s.tripType === t ? "ring-2 ring-primary" : ""}`}
            >
              {t === "ONE_WAY" ? zh.booking.oneWay : zh.booking.roundTrip}
            </button>
          ))}
        </div>
      </div>

      {s.tripType === "ROUND_TRIP" && (
        <div>
          <div className="label">{zh.booking.waitHours}</div>
          <div className="flex gap-3">
            {([1, 2, 4] as const).map((h) => (
              <button
                key={h}
                onClick={() => set("waitHours", h)}
                className={`btn-ghost flex-1 ${s.waitHours === h ? "ring-2 ring-primary" : ""}`}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="label">{zh.booking.time}</div>
        <div className="flex flex-col gap-3">
          {kinds.map((k) => (
            <button
              key={k.id}
              onClick={() => set("timeKind", k.id)}
              className={`card px-4 py-3 text-left ${s.timeKind === k.id ? "ring-2 ring-primary" : ""}`}
            >
              {k.label}
            </button>
          ))}
          {s.timeKind === "SCHEDULE" && (
            <input
              className="field"
              type="datetime-local"
              value={s.scheduleAt}
              min={bounds.min}
              max={bounds.max}
              onChange={(e) => set("scheduleAt", e.target.value)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function StepPassenger({ s, set, isAirport }: StepProps & { isAirport: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="label">{zh.booking.passengerName}</label>
        <input className="field" value={s.passengerName} onChange={(e) => set("passengerName", e.target.value)} />
      </div>
      <div>
        <label className="label">{zh.booking.passengerPhone}</label>
        <input className="field" value={s.passengerPhone} onChange={(e) => set("passengerPhone", e.target.value)} placeholder="13800000000" />
      </div>
      {isAirport && (
        <div>
          <label className="label">{zh.booking.flight}</label>
          <input className="field" value={s.flightCode} onChange={(e) => set("flightCode", e.target.value)} placeholder="CA123" />
        </div>
      )}
      <div>
        <label className="label">{zh.booking.note}</label>
        <textarea className="field" rows={3} value={s.note} onChange={(e) => set("note", e.target.value)} />
      </div>
    </div>
  );
}

function StepConfirm({
  s,
  quote,
  quoteState,
  createdCode,
  submitError,
}: {
  s: BookingState;
  quote: QuoteView | null;
  quoteState: "idle" | "loading" | "done" | "error";
  createdCode: string;
  submitError: string;
}) {
  const vehicleLabel = zh.vehicles.find((v) => v.id === s.vehicle)?.label ?? s.vehicle;
  const rows: [string, string][] = [
    [zh.booking.service, zh.home.services[s.service]],
    [zh.booking.vehicle, vehicleLabel],
    [zh.booking.pickup, s.pickup || "—"],
    [zh.booking.dropoff, s.stops.filter(Boolean).join(" → ") || "—"],
    [zh.booking.tripType, s.tripType === "ONE_WAY" ? zh.booking.oneWay : `${zh.booking.roundTrip} · ${s.waitHours}h`],
    [zh.booking.passengerName, s.passengerName || "—"],
    [zh.booking.passengerPhone, s.passengerPhone || "—"],
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="card divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-muted">{k}</span>
            <span className="max-w-[60%] text-right font-medium">{v}</span>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <div className="mb-1 text-sm text-muted">{zh.booking.priceTitle}</div>
        {quoteState === "loading" ? (
          <div className="text-sm text-muted">…</div>
        ) : quoteState === "error" ? (
          <div className="inline-flex items-center rounded-pill bg-st-cancelled/10 px-3 py-1 text-sm font-semibold text-st-cancelled">
            {zh.booking.quoteError}
          </div>
        ) : quote?.quoteStatus === "WAITING_QUOTE" ? (
          <div className="inline-flex items-center gap-2 rounded-pill bg-st-onway/10 px-3 py-1 text-sm font-semibold text-st-onway">
            {zh.booking.waitingQuote}
          </div>
        ) : (
          <div className="font-display text-2xl font-bold">
            {(quote?.totalAmount ?? 0).toLocaleString("vi-VN")} <span className="text-base font-semibold text-muted">₫</span>
          </div>
        )}
      </div>

      {submitError && (
        <p className="rounded-xl bg-st-cancelled/10 px-3 py-2 text-xs font-medium text-st-cancelled">
          {zh.booking.submitError}: {submitError}
        </p>
      )}
      {createdCode !== "" && (
        <p className="rounded-xl bg-st-completed/10 px-3 py-2 text-xs font-semibold text-st-completed">
          {zh.booking.submitted} {createdCode}
        </p>
      )}
    </div>
  );
}
