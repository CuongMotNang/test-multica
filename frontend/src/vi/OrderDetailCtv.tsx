import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, fmtVND, serviceLabel, statusPill, TIMELINE, type Order } from "./mockApi";
import { vi } from "./strings";

export default function OrderDetailCtv() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api.getOrder(id ?? "").then((o) => {
      if (!o) setNotFound(true);
      else setOrder(o);
    });
  }, [id]);

  if (notFound) {
    return (
      <div className="grid h-full place-items-center px-6">
        <div className="text-center">
          <p className="text-sm text-muted">{vi.order.empty}</p>
          <button className="btn-ghost mt-4" onClick={() => nav("/ctv/app")}>
            {vi.order.back}
          </button>
        </div>
      </div>
    );
  }
  if (!order) return <p className="px-6 py-10 text-center text-sm text-muted">Đang tải…</p>;

  const canCollect = !order.collected && order.price !== null;
  const collectable = canCollect && (order.status === "PROGRESS" || order.status === "COMPLETED");

  return (
    <div className="flex min-h-full flex-col gap-4 px-5 pb-10 pt-4">
      <header className="flex items-center gap-3 pt-1">
        <button aria-label={vi.order.back} className="text-xl leading-none" onClick={() => nav("/ctv/app")}>
          ‹
        </button>
        <div>
          <div className="font-display text-lg font-bold">{vi.order.detail}</div>
          <div className="font-mono text-xs text-muted">{order.code}</div>
        </div>
      </header>

      {/* Trạng thái */}
      <div className="card flex items-center justify-between p-4">
        <div>
          <div className="text-xs text-muted">{vi.order.code}</div>
          <div className="mt-0.5 font-display font-bold">{serviceLabel(order.service)} · {order.vehicle}</div>
        </div>
        <span className={statusPill(order.status)}>{vi.status[order.status]}</span>
      </div>

      {/* Timeline */}
      <div className="card p-4">
        <div className="mb-3 text-sm font-semibold">{vi.order.timeline}</div>
        <div className="flex flex-col gap-1">
          {TIMELINE.map((step, i) => {
            const passed = i <= TIMELINE.findIndex((t) => t.status === order.status);
            return (
              <div key={step.status} className="flex items-center gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className={`h-3 w-3 rounded-full ${
                      passed ? "bg-primary" : i === TIMELINE.length - 1 ? "bg-st-cancelled" : "bg-line"
                    }`}
                  />
                  {i < TIMELINE.length - 1 && <div className={`h-4 w-px ${passed ? "bg-primary/40" : "bg-line"}`} />}
                </div>
                <span className={`text-sm ${passed ? "font-semibold text-ink" : "text-muted"}`}>{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lộ trình */}
      <div className="card p-4">
        <div className="mb-3 text-sm font-semibold">{vi.order.route}</div>
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex items-start gap-2">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
            <div>
              <div className="font-semibold">{order.pickup.place}</div>
              <div className="text-xs text-muted">{order.pickup.at ?? order.scheduleAt ?? ""}</div>
            </div>
          </div>
          {order.stops.map((st, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
              <div>
                <div className="font-semibold">{st.place}</div>
                <div className="text-xs text-muted">{st.at ?? ""}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3 text-xs text-muted">
          <span className="rounded-pill bg-line/70 px-2 py-0.5">{vi.order.tripType}: {order.tripType === "ONE_WAY" ? vi.order.oneWay : vi.order.roundTrip}</span>
          {order.tripType === "ROUND_TRIP" && order.waitHours && (
            <span className="rounded-pill bg-line/70 px-2 py-0.5">{vi.order.waitHours.replace("{h}", String(order.waitHours))}</span>
          )}
          {order.timeKind === "SCHEDULE" && order.scheduleAt && (
            <span className="rounded-pill bg-line/70 px-2 py-0.5">{vi.order.scheduleAt}: {order.scheduleAt}</span>
          )}
          {order.passenger.flight && (
            <span className="rounded-pill bg-line/70 px-2 py-0.5">{vi.order.flight}: {order.passenger.flight}</span>
          )}
        </div>
      </div>

      {/* Hành khách */}
      <div className="card flex items-center justify-between p-4">
        <div>
          <div className="text-xs text-muted">{vi.order.passenger}</div>
          <div className="mt-0.5 font-semibold">{order.passenger.name}</div>
          <div className="text-xs text-muted">{order.passenger.phone}</div>
        </div>
        <a href={`tel:${order.passenger.phone.replace(/[^0-9+]/g, "")}`} className="btn-ghost px-4 py-2 text-sm">
          📞 {vi.order.call}
        </a>
      </div>

      {/* Tài xế */}
      {order.driver && (
        <div className="card flex items-center justify-between p-4">
          <div>
            <div className="text-xs text-muted">{vi.order.driver}</div>
            <div className="mt-0.5 font-semibold">{order.driver.name}</div>
            <div className="font-mono text-xs text-muted">
              {order.driver.plate} · {order.driver.vehicle}
            </div>
          </div>
          <a href={`tel:${order.driver.phone}`} className="btn-ghost px-4 py-2 text-sm">
            📞 {vi.order.call}
          </a>
        </div>
      )}

      {/* Giá cước & thu hộ */}
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">{vi.order.price}</span>
          <span className="font-display text-xl font-bold">{fmtVND(order.price)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-xs">
          <span className="text-muted">{vi.order.collect}</span>
          <span
            className={`rounded-pill px-2 py-0.5 font-semibold ${
              order.collected ? "bg-st-completed/10 text-st-completed" : "bg-st-onway/10 text-st-onway"
            }`}
          >
            {order.collected ? vi.order.collected : vi.order.notCollected}
          </span>
        </div>
        {order.note && (
          <p className="mt-3 rounded-2xl bg-bg p-3 text-xs text-muted">
            <span className="font-semibold text-ink">{vi.order.note}:</span> {order.note}
          </p>
        )}
      </div>

      {/* Hành động */}
      {collectable ? (
        <Link to={`/ctv/app/orders/${order.id}/thuho`} className="btn-primary w-full">
          💵 {vi.order.collect}
        </Link>
      ) : (
        <button className="btn-primary w-full opacity-60" disabled>
          {order.collected ? vi.order.collected : canCollect ? vi.status[order.status] : vi.order.quote}
        </button>
      )}
    </div>
  );
}
