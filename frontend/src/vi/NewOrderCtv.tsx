import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, type NewOrderInput, type ServiceId, type TimeKind, type TripType } from "./mockApi";
import { vi } from "./strings";

const SERVICES: { id: ServiceId; label: string; icon: string }[] = [
  { id: "DAT_XE", label: vi.service.DAT_XE, icon: "🚗" },
  { id: "BAO_XE", label: vi.service.BAO_XE, icon: "🚙" },
  { id: "XE_GHEP", label: vi.service.XE_GHEP, icon: "🧑‍🤝‍🧑" },
  { id: "GUI_HANG", label: vi.service.GUI_HANG, icon: "📦" },
];

const VEHICLES = ["5 chỗ", "7 chỗ (SUV)", "Carnival", "16 chỗ", "29 chỗ", "45 chỗ", "Bán tải"];

const initial: NewOrderInput = {
  service: "DAT_XE",
  vehicle: "5 chỗ",
  pickup: "",
  stops: [""],
  tripType: "ONE_WAY",
  waitHours: 1,
  timeKind: "NOW30",
  scheduleAt: "",
  passengerName: "",
  passengerPhone: "",
  flight: "",
  note: "",
};

export default function NewOrderCtv() {
  const nav = useNavigate();
  const [s, setS] = useState<NewOrderInput>(initial);
  const [submitting, setSubmitting] = useState(false);
  const set = <K extends keyof NewOrderInput>(k: K, v: NewOrderInput[K]) => setS((p) => ({ ...p, [k]: v }));

  const isAirport = /sân bay|noi bai|nội bài|airport|han/i.test(s.pickup + s.stops.join(" "));

  const canSubmit = useMemo(
    () =>
      s.pickup.trim().length > 0 &&
      s.stops.some((d) => d.trim().length > 0) &&
      s.passengerName.trim().length > 0 &&
      s.passengerPhone.trim().length >= 8,
    [s]
  );

  const submit = async () => {
    setSubmitting(true);
    const order = await api.submitOrder(s);
    nav(`/ctv/app/orders/${order.id}`, { state: { created: true } });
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
              {v}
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

      {/* Loại chuyến + chờ */}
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
            <input
              className="field"
              type="datetime-local"
              value={s.scheduleAt}
              onChange={(e) => set("scheduleAt", e.target.value)}
            />
          )}
        </div>
      </div>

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

      <button className="btn-primary w-full" disabled={!canSubmit || submitting} onClick={submit}>
        {submitting ? "Đang tạo…" : vi.newOrder.submit}
      </button>
    </div>
  );
}
