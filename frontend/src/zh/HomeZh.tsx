import { Link } from "react-router-dom";
import { zh } from "./strings";

const services = [
  { id: "DAT_XE", label: zh.home.services.DAT_XE, icon: "🚗" },
  { id: "BAO_XE", label: zh.home.services.BAO_XE, icon: "🚙" },
  { id: "XE_GHEP", label: zh.home.services.XE_GHEP, icon: "🧑‍🤝‍🧑" },
  { id: "GUI_HANG", label: zh.home.services.GUI_HANG, icon: "📦" },
];

export default function HomeZh() {
  return (
    <div className="flex flex-col gap-5 px-6 pb-10 pt-4">
      <div className="card p-5">
        <div className="text-sm text-muted">{zh.home.hi}, 张伟</div>
        <div className="mt-1 font-display text-lg font-bold">{zh.tagline}</div>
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
        <div className="rounded-2xl border border-line p-4 text-center text-sm text-muted">暂无订单</div>
      </div>

      <p className="px-1 text-center text-xs text-muted">
        本客户端不含代收款 / 佣金功能（仅越南合作伙伴端）。
      </p>
    </div>
  );
}
