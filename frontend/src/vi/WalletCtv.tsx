import { useEffect, useState } from "react";
import { getWallet, fmtVND, type Wallet } from "./mockApi";
import { vi } from "./strings";

const KIND_ICON = { COMMISSION: "🧾", TOPUP: "➕", WITHDRAW: "🏦" } as const;

export default function WalletCtv() {
  const [wallet, setWallet] = useState<Wallet | null>(null);

  useEffect(() => {
    getWallet().then(setWallet);
  }, []);

  if (!wallet) return <p className="px-6 py-10 text-center text-sm text-muted">Đang tải…</p>;

  return (
    <div className="flex min-h-full flex-col gap-4 px-5 pb-10 pt-4">
      <header className="pt-1">
        <div className="font-display text-lg font-bold">{vi.wallet.title}</div>
      </header>

      {/* Số dư */}
      <div className="rounded-3xl bg-primary p-5 text-white shadow-card">
        <div className="text-xs text-white/70">{vi.wallet.balance}</div>
        <div className="mt-1 font-display text-3xl font-bold">{fmtVND(wallet.balance)}</div>
        <div className="mt-4 flex gap-3">
          <div className="flex-1 rounded-2xl bg-white/10 px-3 py-2.5">
            <div className="text-[11px] text-white/70">{vi.wallet.pending}</div>
            <div className="font-display font-bold">{fmtVND(wallet.pendingCommission)}</div>
          </div>
          <div className="flex-1 rounded-2xl bg-white/10 px-3 py-2.5">
            <div className="text-[11px] text-white/70">{vi.wallet.total}</div>
            <div className="font-display font-bold">{fmtVND(wallet.totalCommission)}</div>
          </div>
        </div>
        <button className="mt-4 w-full rounded-pill bg-accent py-3 font-semibold text-ink">
          {vi.wallet.withdraw}
        </button>
        <p className="mt-2 text-center text-[11px] text-white/60">{vi.wallet.withdrawSoon}</p>
      </div>

      {/* Lịch sử */}
      <div className="flex flex-col gap-2.5">
        <div className="text-sm font-semibold">{vi.wallet.history}</div>
        {wallet.txns.length === 0 ? (
          <div className="card grid h-24 place-items-center text-sm text-muted">{vi.wallet.empty}</div>
        ) : (
          wallet.txns.map((t) => (
            <div key={t.id} className="card flex items-center gap-3 p-3.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-bg text-lg" aria-hidden>
                {KIND_ICON[t.kind]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{t.title}</div>
                <div className="text-xs text-muted">
                  {vi.wallet.kinds[t.kind]} · {t.at}
                </div>
              </div>
              <div className="text-right">
                <div className={`font-display text-sm font-bold ${t.amount > 0 ? "text-st-completed" : "text-ink"}`}>
                  {t.amount > 0 ? "+" : ""}
                  {fmtVND(t.amount)}
                </div>
                <div
                  className={`text-[11px] font-semibold ${
                    t.status === "DONE"
                      ? "text-st-completed"
                      : t.status === "PENDING"
                        ? "text-st-onway"
                        : "text-st-cancelled"
                  }`}
                >
                  {vi.wallet.states[t.status]}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <p className="px-1 text-center text-xs text-muted">
        {vi.wallet.demoNote}
      </p>
    </div>
  );
}
