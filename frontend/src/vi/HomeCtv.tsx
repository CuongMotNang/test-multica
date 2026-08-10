import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage, fmtVND, getAccount, isAuthed, serviceLabel, statusPill, type Order, type OrderStatus } from "./mockApi";
import { vi } from "./strings";

type Filter = "ALL" | "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
// Đồng bộ backend: OrderStatus enum.
const ACTIVE_STATES: OrderStatus[] = ["ACCEPTED", "DRIVER_ASSIGNED", "DRIVER_ON_THE_WAY", "DRIVER_ARRIVED", "IN_PROGRESS"];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "ALL", label: vi.home.filters.ALL },
  { id: "PENDING", label: vi.home.filters.PENDING },
  { id: "ACTIVE", label: vi.home.filters.ACTIVE },
  { id: "COMPLETED", label: vi.home.filters.COMPLETED },
  { id: "CANCELLED", label: vi.home.filters.CANCELLED },
];

/** Ngày hiện tại theo giờ địa phương (yyyy-mm-dd) — đếm đơn hôm nay. */
function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function HomeCtv() {
  const nav = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const account = getAccount();

  const load = useCallback(() => {
    if (!isAuthed()) {
      nav("/ctv/login", { replace: true });
      return;
    }
    setLoading(true);
    setError("");
    api
      .listOrders()
      .then((list) => setOrders(list))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [nav]);

  useEffect(load, [load]);

  const filtered = useMemo(() => {
    switch (filter) {
      case "PENDING":
        return orders.filter((o) => o.status === "PENDING");
      case "ACTIVE":
        return orders.filter((o) => ACTIVE_STATES.includes(o.status));
      case "COMPLETED":
        return orders.filter((o) => o.status === "COMPLETED");
      case "CANCELLED":
        return orders.filter((o) => o.status === "CANCELLED");
      default:
        return orders;
    }
  }, [orders, filter]);

  const todayCount = orders.filter((o) => o.createdAt.startsWith(todayStr())).length;
  const revenue = orders.reduce((s, o) => s + (o.price ?? 0), 0);
  const name = account?.fullName ?? account?.username ?? "CTV";

  return (
    <div className="flex min-h-full flex-col gap-4 px-5 pb-24 pt-4">
      <header className="flex items-center justify-between pt-1">
        <div>
          <div className="text-sm text-muted">
            {vi.home.hi}, {name} 👋
          </div>
          <div className="font-display text-lg font-bold">Xechung CTV</div>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 font-display font-bold text-primary">
          {name.slice(0, 1).toUpperCase()}
        </div>
      </header>

      {/* Thống kê nhanh */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3">
          <div className="text-xs text-muted">{vi.home.stats.today}</div>
          <div className="mt-0.5 font-display text-lg font-bold">{todayCount}</div>
        </div>
        <div className="card p-3">
          <div className="text-xs text-muted">{vi.home.stats.revenue}</div>
          <div className="mt-0.5 font-display text-sm font-bold">{fmtVND(revenue)}</div>
        </div>
        <div className="card p-3">
          <div className="text-xs text-muted">{vi.home.stats.commission}</div>
          <div className="mt-0.5 font-display text-sm font-bold text-primary">+{fmtVND(Math.round(revenue * 0.1))}</div>
        </div>
      </div>

      {/* Bộ lọc trạng thái */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-pill px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === f.id ? "bg-primary text-white" : "bg-surface text-muted shadow-card"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Danh sách đơn */}
      <div className="flex flex-col gap-3">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted">Đang tải…</p>
        ) : error ? (
          <div className="card grid gap-2 p-6 text-center">
            <p className="text-sm font-semibold text-st-cancelled">{vi.home.error}</p>
            <p className="text-xs text-muted">{error}</p>
            <button className="btn-ghost mx-auto mt-1 px-5 text-sm" onClick={load}>
              {vi.home.retry}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card grid h-32 place-items-center px-4 text-center text-sm text-muted">{vi.home.empty}</div>
        ) : (
          filtered.map((o) => <OrderCard key={o.id} order={o} />)
        )}
      </div>

      {/* Nút đặt đơn hộ */}
      <Link to="/ctv/app/new" className="btn-primary fixed bottom-20 left-1/2 z-10 w-[calc(100%-8.5rem)] -translate-x-1/2 shadow-card">
        {vi.home.fab}
      </Link>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  return (
    <Link to={`/ctv/app/orders/${order.id}`} className="card block p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-muted">{order.code}</span>
        <span className={statusPill(order.status)}>{vi.status[order.status]}</span>
      </div>

      <div className="mt-3 flex flex-col gap-1.5 text-sm">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
          <span className="font-semibold">{order.pickup.place}</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
          <span className="text-ink/80">{order.stops[0]?.place}</span>
          {order.stops.length > 1 && (
            <span className="rounded-pill bg-line px-1.5 text-[10px] font-semibold text-muted">
              +{order.stops.length}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs">
        <span className="rounded-pill bg-line/70 px-2 py-0.5 font-semibold">
          {serviceLabel(order.service)} · {order.vehicle}
        </span>
        <div className="flex items-center gap-2">
          {order.price !== null && (
            <span className="font-display font-bold text-ink">{fmtVND(order.price)}</span>
          )}
          <span
            className={`rounded-pill px-2 py-0.5 font-semibold ${
              order.thuHoAmount === 0
                ? "bg-line/70 text-muted"
                : order.thuHoStatus === "CTV_PAID"
                  ? "bg-st-completed/10 text-st-completed"
                  : "bg-st-onway/10 text-st-onway"
            }`}
          >
            {order.thuHoAmount === 0 ? vi.order.noCollect : vi.thuhoStatus[order.thuHoStatus]}
          </span>
        </div>
      </div>
    </Link>
  );
}
