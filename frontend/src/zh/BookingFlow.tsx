import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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

export default function BookingFlow() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [s, setS] = useState<BookingState>(initial);
  const set = <K extends keyof BookingState>(k: K, v: BookingState[K]) => setS((p) => ({ ...p, [k]: v }));

  const isAirport = /机场|noi bai|nội bài|airport/i.test(s.pickup + s.stops.join(" "));
  const autoPriced = AUTO_PRICE.includes(s.vehicle);

  const canNext = useMemo(() => {
    if (step === 1) return s.pickup.trim().length > 0 && s.stops.some((d) => d.trim().length > 0);
    if (step === 3) return s.passengerName.trim().length > 0 && s.passengerPhone.trim().length >= 8;
    return true;
  }, [step, s]);

  const last = zh.booking.steps.length - 1;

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
        {step === 2 && <StepTime s={s} set={set} />}
        {step === 3 && <StepPassenger s={s} set={set} isAirport={isAirport} />}
        {step === 4 && <StepConfirm s={s} autoPriced={autoPriced} />}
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
          <button className="btn-primary flex-1" onClick={() => nav("/zh")}>
            {zh.booking.confirm}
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

function StepTime({ s, set }: StepProps) {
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

function StepConfirm({ s, autoPriced }: { s: BookingState; autoPriced: boolean }) {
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
        {autoPriced ? (
          <div className="font-display text-2xl font-bold">
            420.000 <span className="text-base font-semibold text-muted">₫</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-pill bg-st-onway/10 px-3 py-1 text-sm font-semibold text-st-onway">
            {zh.booking.waitingQuote}
          </div>
        )}
      </div>
    </div>
  );
}
