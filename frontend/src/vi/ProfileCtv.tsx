import { useNavigate } from "react-router-dom";
import { clearAuth, getAccount } from "./mockApi";
import { vi } from "./strings";

const MENU: { key: string; label: string; icon: string }[] = [
  { key: "settings", label: vi.profile.menu.settings, icon: "⚙️" },
  { key: "support", label: vi.profile.menu.support, icon: "💬" },
  { key: "about", label: vi.profile.menu.about, icon: "ℹ️" },
];

export default function ProfileCtv() {
  const nav = useNavigate();
  const account = getAccount();
  const name = account?.fullName ?? account?.username ?? "CTV";
  const phone = account?.phone ?? "";

  const logout = () => {
    clearAuth();
    nav("/ctv/login", { replace: true });
  };

  return (
    <div className="flex min-h-full flex-col gap-4 px-5 pb-10 pt-4">
      <header className="pt-1">
        <div className="font-display text-lg font-bold">{vi.profile.title}</div>
      </header>

      <div className="card flex items-center gap-4 p-4">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-primary font-display text-xl font-bold text-white">
          {name.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div className="font-display font-bold">{name}</div>
          <div className="text-xs text-muted">
            {phone || account?.username} · {vi.profile.role}
          </div>
        </div>
      </div>

      <div className="card divide-y divide-line">
        {MENU.map((m) => (
          <button key={m.key} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-semibold">
            <span aria-hidden>{m.icon}</span>
            {m.label}
            <span className="ml-auto text-muted">›</span>
          </button>
        ))}
        <button
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-semibold text-st-cancelled"
          onClick={logout}
        >
          <span aria-hidden>🚪</span>
          {vi.profile.menu.logout}
        </button>
      </div>

      <p className="px-1 text-center text-xs text-muted">
        {vi.appName} · v0.1 · {vi.tagline}
      </p>
    </div>
  );
}
