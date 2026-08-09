import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, fmtVND, type Order } from "./mockApi";
import { vi } from "./strings";

type Method = "CASH" | "BANK" | "EWALLET";

const METHODS: { id: Method; label: string; icon: string }[] = [
  { id: "CASH", label: vi.thuho.methods.CASH, icon: "💵" },
  { id: "BANK", label: vi.thuho.methods.BANK, icon: "🏦" },
  { id: "EWALLET", label: vi.thuho.methods.EWALLET, icon: "📱" },
];

export default function ThuHoCtv() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [method, setMethod] = useState<Method>("CASH");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getOrder(id ?? "").then((o) => setOrder(o ?? null));
  }, [id]);

  if (!order) return <p className="px-6 py-10 text-center text-sm text-muted">Đang tải…</p>;

  if (done) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-st-completed/15 text-3xl">✅</div>
        <div className="font-display text-lg font-bold">{vi.thuho.success}</div>
        <p className="text-sm text-muted">{vi.thuho.successNote}</p>
        <button className="btn-primary mt-4 w-full" onClick={() => nav("/ctv/app")}>
          {vi.thuho.done}
        </button>
      </div>
    );
  }

  const confirm = async () => {
    setSubmitting(true);
    await api.collectPayment(order.id, method, order.price ?? 0);
    setDone(true);
  };

  return (
    <div className="flex min-h-full flex-col gap-4 px-5 pb-10 pt-4">
      <header className="flex items-center gap-3 pt-1">
        <button aria-label={vi.order.back} className="text-xl leading-none" onClick={() => nav(-1)}>
          ‹
        </button>
        <div>
          <div className="font-display text-lg font-bold">{vi.thuho.title}</div>
          <div className="font-mono text-xs text-muted">{order.code}</div>
        </div>
      </header>

      {/* Tóm tắt đơn */}
      <div className="card p-4">
        <div className="text-sm text-muted">{vi.order.route}</div>
        <div className="mt-2 flex flex-col gap-1.5 text-sm">
          <div className="flex items-start gap-2">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
            <span className="font-semibold">{order.pickup.place}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
            <span className="text-ink/80">{order.stops[0]?.place}</span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className="text-sm text-muted">{vi.thuho.amount}</span>
          <span className="font-display text-xl font-bold text-primary">{fmtVND(order.price)}</span>
        </div>
      </div>

      {/* Phương thức thu */}
      <div className="card p-4">
        <div className="mb-3 text-sm font-semibold">{vi.thuho.method}</div>
        <div className="grid grid-cols-3 gap-3">
          {METHODS.map((m) => (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={`card flex flex-col items-center gap-1.5 px-2 py-4 text-xs font-semibold ${
                method === m.id ? "ring-2 ring-primary" : ""
              }`}
            >
              <span className="text-2xl" aria-hidden>
                {m.icon}
              </span>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <button className="btn-primary w-full" disabled={submitting} onClick={confirm}>
        {submitting ? "…" : `${vi.thuho.confirm} · ${fmtVND(order.price)}`}
      </button>
    </div>
  );
}
