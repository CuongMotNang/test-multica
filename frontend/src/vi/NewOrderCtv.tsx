import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { VEHICLE_LABELS } from "../lib/api";
import type { CreateOrderInput, QuoteView } from "../lib/types";
import { api, errorMessage, fmtVND, type CustomerType, type ServiceId, type TimeKind, type TripType, type VehicleType } from "./mockApi";
import { vi } from "./strings";

const SERVICES: { id: ServiceId; label: string; icon: string }[] = [
  { id: "DAT_XE", label: vi.service.DAT_XE, icon: "🚗" },
  { id: "BAO_XE", label: vi.service.BAO_XE, icon: "🚙" },
  { id: "XE_GHEP", label: vi.service.XE_GHEP, icon: "🧑‍🤝‍🧑" },
  { id: "GUI_HANG", label: vi.service.GUI_HANG, icon: "📦" },
];

const VEHICLES: VehicleType[] = ["CHO5", "CHO7", "CARNIVAL", "CHO16", "CHO29", "CHO45", "BAN_TAI"];

/** Định dạng datetime-local: yyyy-MM-ddTHH:mm */
function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** §23: chỉ đặt từ hiện tại → tối đa 7 ngày. */
function scheduleBounds(): { min: string; max: string } {
  const now = new Date();
  const max = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return { min: toLocalInput(now), max: toLocalInput(max) };
}

interface InvoiceDraft {
  taxName: string;
  taxCode: string;
  address: string;
  email: string;
  phone: string;
}

type QuoteState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; view: QuoteView }
  | { status: "error"; message: string };

const initial = {
  service: "DAT_XE" as ServiceId,
  vehicle: "CHO5" as VehicleType,
  pickup: "",
  stops: [""],
  tripType: "ONE_WAY" as TripType,
  waitHours: 1 as 1 | 2 | 4,
  timeKind: "NOW30" as TimeKind,
  scheduleAt: "",
  passengerName: "",
  passengerPhone: "",
  flight: "",
  note: "",
  customerType: "NORMAL" as CustomerType,
  thuHoText: "",
};

export default function NewOrderCtv() {
  const nav = useNavigate();
  const [s, setS] = useState(initial);
  const [invoice, setInvoice] = useState<InvoiceDraft>({ taxName: "", taxCode: "", address: "", email: "", phone: "" });
  const [quote, setQuote] = useState<QuoteState>({ status: "idle" });
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = <K extends keyof typeof initial>(k: K, v: (typeof initial)[K]) => setS((p) => ({ ...p, [k]: v }));

  const isAirport = /sân bay|noi bai|nội bài|airport|han/i.test(s.pickup + s.stops.join(" "));

  // §23 — chặn quá khứ / quá 7 ngày
  const bounds = useMemo(scheduleBounds, []);
  const scheduleInvalid = useMemo(() => {
    if (s.timeKind !== "SCHEDULE" || !s.scheduleAt) return false;
    const t = new Date(s.scheduleAt).getTime();
    if (Number.isNaN(t)) return false;
    if (t < new Date(bounds.min).getTime()) return vi.newOrder.schedulePast;
    if (t > new Date(bounds.max).getTime()) return vi.newOrder.scheduleTooFar;
    return false;
  }, [s.timeKind, s.scheduleAt, bounds]);

  // §5.3 — tiền thu hộ: để trống = không thu hộ
  const thuHoInvalid = useMemo(() => {
    const t = s.thuHoText.trim();
    if (t === "") return false;
    const n = Number(t.replace(/[.\s]/g, ""));
    return !Number.isInteger(n) || n <= 0 ? vi.newOrder.thuHoInvalid : false;
  }, [s.thuHoText]);

  const toLabel = s.stops.find((d) => d.trim().length > 0)?.trim();
  const quoteKey = `${s.service}|${s.tripType}|${s.vehicle}|${s.waitHours}|${s.pickup.trim()}|${toLabel ?? ""}`;
  const quoteReady = s.pickup.trim().length > 0 && !!toLabel;

  // Báo giá thật (POST /api/pricing/quote) — debounce nhẹ khi form thay đổi
  const quoteTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!quoteReady) {
      setQuote({ status: "idle" });
      return;
    }
    clearTimeout(quoteTimer.current);
    quoteTimer.current = setTimeout(() => {
      setQuote({ status: "loading" });
      api
        .quote({
          service: s.service,
          tripType: s.tripType,
          vehicleType: s.vehicle,
          waitHours: s.tripType === "ROUND_TRIP" ? s.waitHours : null,
          fromLabel: s.pickup.trim(),
          toLabel,
        })
        .then((view) => setQuote({ status: "done", view }))
        .catch((e) => setQuote({ status: "error", message: errorMessage(e) }));
    }, 500);
    return () => clearTimeout(quoteTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, quoteReady]);

  const canSubmit = useMemo(() => {
    const base =
      s.pickup.trim().length > 0 &&
      s.stops.some((d) => d.trim().length > 0) &&
      s.passengerName.trim().length > 0 &&
      s.passengerPhone.trim().length >= 8;
    const invoiceOk = s.customerType !== "INVOICE" || (invoice.taxName.trim().length > 0 && invoice.taxCode.trim().length > 0);
    return base && invoiceOk && !thuHoInvalid && !scheduleInvalid;
  }, [s, invoice, thuHoInvalid, scheduleInvalid]);

  const submit = async () => {
    const thuHo = s.thuHoText.trim() === "" ? 0 : Number(s.thuHoText.replace(/[.\s]/g, ""));
    setSubmitting(true);
    setSubmitError("");
    const input: CreateOrderInput = {
      service: s.service,
      tripType: s.tripType,
      vehicleType: s.vehicle,
      customerType: s.customerType,
      scheduledAt: s.timeKind === "SCHEDULE" && s.scheduleAt ? new Date(s.scheduleAt).toISOString() : null,
      pickupSoonMin: s.timeKind === "NOW15" ? 15 : s.timeKind === "NOW30" ? 30 : null,
      waitHours: s.tripType === "ROUND_TRIP" ? s.waitHours : null,
      destinations: [
        { address: s.pickup.trim(), isAirport },
        ...s.stops.filter((d) => d.trim().length > 0).map((d) => ({ address: d.trim() })),
      ],
      passengerName: s.passengerName.trim(),
      passengerPhone: s.passengerPhone.trim(),
      flightCode: isAirport && s.flight.trim() ? s.flight.trim() : null,
      thuHoAmount: thuHo || null,
      note: s.note.trim() || null,
    };
    try {
      const order = await api.createOrder(input);
      nav(`/ctv/app/orders/${order.id}`, { state: { created: true } });
    } catch (e) {
      setSubmitError(errorMessage(e));
      setSubmitting(false);
    }
  };

  const setStop = (i: number, v: string) => set("stops", s.stops.map((d, idx) => (idx === i ? v : d)));
  const addStop = () => s.stops.length < 3 && set("stops", [...s.stops, ""]);

  return (
    <div className="flex min-h-full flex-col gap-4 px-5 pb-10 pt-4">
      <header className="pt-1">
        <div className="font-display text-lg font-bold">{vi.newOrder.title}</div>
        <div className="text-xs text-muted">{vi.newOrder.subtitle}</div>
      </header>

      {/* Dịch vụ */}
      <div>
        <div className="label">{vi.newOrder.service}</div>
        <div className="grid grid-cols-4 gap-2">
          {SERVICES.map((sv) => (
            <button
              key={sv.id}
              onClick={() => set("service", sv.id)}
              className={`card flex flex-col items-center gap-1 px-1 py-3 text-[11px] font-semibold ${
                s.service === sv.id ? "ring-2 ring-primary" : ""
              }`}
            >
              <span className="text-xl" aria-hidden>
                {sv.icon}
              </span>
              {sv.label}
            </button>
          ))}
        </div>
      </div>

      {/* Xe */}
      <div>
        <div className="label">{vi.newOrder.vehicle}</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {VEHICLES.map((v) => (
            <button
              key={v}
              onClick={() => set("vehicle", v)}
              className={`shrink-0 rounded-pill px-3.5 py-1.5 text-xs font-semibold transition ${
                s.vehicle === v ? "bg-primary text-white" : "bg-surface text-muted shadow-card"
              }`}
            >
              {VEHICLE_LABELS[v]}
            </button>
          ))}
        </div>
      </div>

      {/* Lộ trình */}
      <div>
        <div className="label">{vi.newOrder.pickup}</div>
        <input className="field" value={s.pickup} onChange={(e) => set("pickup", e.target.value)} placeholder="Sân bay Nội Bài (HAN)" />
      </div>
      {s.stops.map((d, i) => (
        <div key={i}>
          <div className="label">
            {vi.newOrder.dropoff} {s.stops.length > 1 ? i + 1 : ""}
          </div>
          <input className="field" value={d} onChange={(e) => setStop(i, e.target.value)} placeholder="Hà Nội — Phố cổ" />
        </div>
      ))}
      {s.stops.length < 3 && (
        <button className="btn-ghost w-full text-sm" onClick={addStop}>
          + {vi.newOrder.addStop}
        </button>
      )}

      {/* Loại chuyến + chờ + thời gian */}
      <div className="card p-4">
        <div className="label">{vi.newOrder.tripType}</div>
        <div className="flex gap-2">
          {(["ONE_WAY", "ROUND_TRIP"] as TripType[]).map((t) => (
            <button
              key={t}
              onClick={() => set("tripType", t)}
              className={`btn-ghost flex-1 py-2 text-sm ${s.tripType === t ? "ring-2 ring-primary" : ""}`}
            >
              {t === "ONE_WAY" ? vi.order.oneWay : vi.order.roundTrip}
            </button>
          ))}
        </div>
        {s.tripType === "ROUND_TRIP" && (
          <>
            <div className="label mt-4">{vi.newOrder.wait}</div>
            <div className="flex gap-2">
              {([1, 2, 4] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => set("waitHours", h)}
                  className={`btn-ghost flex-1 py-2 text-sm ${s.waitHours === h ? "ring-2 ring-primary" : ""}`}
                >
                  {h}h
                </button>
              ))}
            </div>
          </>
        )}
        <div className="label mt-4">{vi.newOrder.timeKind}</div>
        <div className="flex flex-col gap-2">
          {(
            [
              { id: "NOW15", label: vi.newOrder.now15 },
              { id: "NOW30", label: vi.newOrder.now30 },
              { id: "SCHEDULE", label: vi.newOrder.schedule },
            ] as { id: TimeKind; label: string }[]
          ).map((k) => (
            <button
              key={k.id}
              onClick={() => set("timeKind", k.id)}
              className={`card px-4 py-2.5 text-left text-sm ${s.timeKind === k.id ? "ring-2 ring-primary" : ""}`}
            >
              {k.label}
            </button>
          ))}
          {s.timeKind === "SCHEDULE" && (
            <>
              <input
                className="field"
                type="datetime-local"
                value={s.scheduleAt}
                min={bounds.min}
                max={bounds.max}
                onChange={(e) => set("scheduleAt", e.target.value)}
              />
              {scheduleInvalid ? (
                <p className="text-xs font-semibold text-st-cancelled">{scheduleInvalid}</p>
              ) : (
                <p className="text-xs text-muted">
                  {vi.newOrder.schedule} · {bounds.min.slice(0, 10)} → {bounds.max.slice(0, 10)}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Báo giá dự kiến (thật — POST /api/pricing/quote) */}
      {quote.status !== "idle" && (
        <div className="card flex items-center justify-between p-4">
          <span className="text-sm text-muted">{vi.newOrder.quotePreview}</span>
          {quote.status === "loading" ? (
            <span className="text-sm font-semibold text-muted">Đang tính…</span>
          ) : quote.status === "error" ? (
            <span className="text-xs font-semibold text-st-onway">{vi.newOrder.quoteError}</span>
          ) : quote.view.quoteStatus === "WAITING_QUOTE" ? (
            <span className="rounded-pill bg-st-pending/10 px-2.5 py-1 text-xs font-semibold text-st-pending">
              {vi.newOrder.quoteWaiting}
            </span>
          ) : (
            <span className="font-display text-xl font-bold">{fmtVND(quote.view.totalAmount)}</span>
          )}
        </div>
      )}

      {/* Hành khách */}
      <div className="card flex flex-col gap-4 p-4">
        <div>
          <div className="label">{vi.newOrder.passengerName}</div>
          <input className="field" value={s.passengerName} onChange={(e) => set("passengerName", e.target.value)} placeholder="Nguyễn Văn A" />
        </div>
        <div>
          <div className="label">{vi.newOrder.passengerPhone}</div>
          <input
            className="field"
            value={s.passengerPhone}
            onChange={(e) => set("passengerPhone", e.target.value)}
            placeholder="+84 912 345 678"
          />
        </div>
        {isAirport && (
          <div>
            <div className="label">{vi.newOrder.flight}</div>
            <input className="field" value={s.flight} onChange={(e) => set("flight", e.target.value)} placeholder="VN123" />
          </div>
        )}
        <div>
          <div className="label">{vi.newOrder.note}</div>
          <textarea className="field" rows={3} value={s.note} onChange={(e) => set("note", e.target.value)} />
        </div>
      </div>

      {/* §5.3 / §11 — Loại khách + hóa đơn */}
      <div className="card p-4">
        <div className="label">{vi.newOrder.customerType}</div>
        <div className="flex gap-2">
          {(
            [
              { id: "NORMAL", label: vi.newOrder.customerNormal },
              { id: "INVOICE", label: vi.newOrder.customerInvoice },
            ] as { id: CustomerType; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => set("customerType", t.id)}
              className={`btn-ghost flex-1 py-2 text-sm ${s.customerType === t.id ? "ring-2 ring-primary" : ""}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {s.customerType === "INVOICE" && (
          <div className="mt-4 flex flex-col gap-3">
            <p className="rounded-2xl bg-bg px-3 py-2 text-xs text-muted">{vi.newOrder.invoiceHint}</p>
            <div>
              <label className="label">{vi.newOrder.taxName} *</label>
              <input className="field" value={invoice.taxName} onChange={(e) => setInvoice({ ...invoice, taxName: e.target.value })} placeholder="Công ty TNHH ABC" />
            </div>
            <div>
              <label className="label">{vi.newOrder.taxCode} *</label>
              <input className="field" value={invoice.taxCode} onChange={(e) => setInvoice({ ...invoice, taxCode: e.target.value })} placeholder="0101234567" />
            </div>
            <div>
              <label className="label">{vi.newOrder.taxAddress}</label>
              <input className="field" value={invoice.address} onChange={(e) => setInvoice({ ...invoice, address: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{vi.newOrder.taxEmail}</label>
                <input className="field" type="email" value={invoice.email} onChange={(e) => setInvoice({ ...invoice, email: e.target.value })} />
              </div>
              <div>
                <label className="label">{vi.newOrder.taxPhone}</label>
                <input className="field" value={invoice.phone} onChange={(e) => setInvoice({ ...invoice, phone: e.target.value })} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* §5.3 — Tiền thu hộ CTV khai báo lúc tạo đơn */}
      <div className="card p-4">
        <div className="label">{vi.newOrder.thuHo}</div>
        <input
          className="field"
          inputMode="numeric"
          value={s.thuHoText}
          onChange={(e) => set("thuHoText", e.target.value)}
          placeholder={vi.newOrder.thuHoPlaceholder}
        />
        {thuHoInvalid ? (
          <p className="mt-1 text-xs font-semibold text-st-cancelled">{thuHoInvalid}</p>
        ) : (
          <p className="mt-1 text-xs text-muted">{vi.newOrder.thuHoHint}</p>
        )}
      </div>

      {submitError && <p className="rounded-2xl bg-st-cancelled/10 px-3 py-2 text-xs font-semibold text-st-cancelled">{submitError}</p>}

      <button className="btn-primary w-full" disabled={!canSubmit || submitting} onClick={submit}>
        {submitting ? "Đang tạo…" : vi.newOrder.submit}
      </button>
    </div>
  );
}
