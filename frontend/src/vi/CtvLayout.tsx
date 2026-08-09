import { NavLink, Outlet } from "react-router-dom";
import { vi } from "./strings";

const tabs = [
  { to: "/ctv/app", end: true, label: vi.tabs.orders, icon: "🗒️" },
  { to: "/ctv/app/new", end: false, label: vi.tabs.new, icon: "➕" },
  { to: "/ctv/app/wallet", end: false, label: vi.tabs.wallet, icon: "👛" },
  { to: "/ctv/app/profile", end: false, label: vi.tabs.profile, icon: "👤" },
];

/** Bố cục App CTV: nội dung + thanh tab dưới (giữ nguyên khi chuyển màn). */
export default function CtvLayout() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>
      <nav className="flex border-t border-line bg-surface px-2 pb-2 pt-1">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
                isActive ? "bg-primary/10 text-primary" : "text-muted"
              }`
            }
          >
            <span className="text-lg leading-none" aria-hidden>
              {t.icon}
            </span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
