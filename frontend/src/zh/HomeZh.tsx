import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, clearAuth, errorMessage, getAccount, isAuthed, type OrderView } from "../lib/api";
import { zh } from "./strings";

const services = [
  { id: "DAT_XE", label: zh.home.services.DAT_XE, icon: "🚗" },
  { id: "BAO_XE", label: zh.home.services.BAO_XE, icon: "🚙" },
  { id: "XE_GHEP", label: zh.home.services.XE_GHEP, icon: "🧑‍🤝‍🧑" },
  { id: "GUI_HANG", label: zh.home.services.GUI_HANG, icon: "📦" },
];

function vehicleLabel(v: string): string {
  return zh.vehicles.find((x) => x.id === v)?.label ?? v;
}

export default function HomeZh() {
  const nav = useNavigate();
  const account = getAccount();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthed()) {
      nav("/zh/login", { replace: true });
      return;
    }
    api
      .listOrders()
      .then((list) => {
        setOrders(list);
        setLoading(false);
      })
      .catch((e) => {
        setError(errorMessage(e));
        setLoading(false);
      });
  }, [nav]);

  const name = account?.fullName || account?.username || "用户";

  return (
    <div className="flex flex-col gap-5 px-6 pb-10 pt-4">
      <div className="card p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm text-muted">
              {zh.home.hi}, {name}
            </div>
            <div className="mt-1 font-display text-lg font-bold">{zh.tagline}</div>
          </div>
          <button
            className="rounded-pill bg-line/70 px-3 py-1 text-xs font-semibold text-muted"
            onClick={() => {
              clearAuth();
              nav("/zh/login", { replace: true });
            }}
          >
            {zh.home.logout}
          </button>
        </div>
        <Link to="/zh/booking" className="btn-primary mt-4 w-full">
          {zh.home.book}
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {services.map((s) => (
          <Link
            key={s.id}
            to="/zh/booking"
            className="card flex flex-col items-center gap-2 py-4 text-center text-xs font-semibold"
          >
            <span className="text-2xl" aria-hidden>
              {s.icon}
            </span>
            {s.label}
          </Link>
        ))}
      </div>

      <div className="card p-4">
        <div className="mb-2 font-semibold">{zh.home.myOrders}</div>
        {loading ? (
          <p className="py-6 text-center text-sm text-muted">…</p>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-line p-4 text-center">
            <p className="text-sm font-semibold text-st-cancelled">{zh.home.loadError}</p>
            <p className="text-xs text-muted">{error}</p>
            <button className="btn-ghost mt-1 px-4 text-xs" onClick={() => window.location.reload()}>
              {zh.home.retry}
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-line p-4 text-center text-sm text-muted">{zh.home.empty}</div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-muted">{o.code}</span>
                  <span className="rounded-pill bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    {zh.home.statusLabel[o.status]}
                  </span>
                </div>
                <div className="mt-2 flex flex-col gap-1 text-xs">
                  <div>
                    <span className="mr-1 text-muted">{zh.home.route}:</span>
                    <span className="font-medium">{o.pickup.place}</span>
                    {o.stops[0] && (
                      <>
                        <span className="mx-1 text-muted">→</span>
                        <span>{o.stops[0].place}</span>
                      </>
                    )}
                  </div>
                  <div className="text-muted">
                    {zh.vehicles.find((v) => v.id === o.vehicleType)?.label ?? vehicleLabel(o.vehicle)} ·{" "}
                    {o.pickup.at ?? o.scheduleAt ?? ""}
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                  <span className="text-[11px] text-muted">
                    {zh.home.time}: {o.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                  <span className="font-display font-bold">{o.price !== null ? o.price.toLocaleString("vi-VN") + " ₫" : zh.booking.waitingQuote}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="px-1 text-center text-xs text-muted">
        本客户端不含代收款 / 佣金功能（仅越南合作伙伴端）。
      </p>
    </div>
  );
}
