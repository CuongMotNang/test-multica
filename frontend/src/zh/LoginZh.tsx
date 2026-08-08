import { Link } from "react-router-dom";
import { zh } from "./strings";

export default function LoginZh() {
  return (
    <div className="flex flex-col gap-5 px-6 pb-8 pt-6">
      <div className="flex flex-col items-center gap-2 pt-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-white font-display text-2xl">车</div>
        <div className="font-display text-xl font-bold">{zh.appName}</div>
        <div className="text-sm text-muted">{zh.tagline}</div>
      </div>

      <div className="flex flex-col gap-4 pt-2">
        <div>
          <label className="label">{zh.login.account}</label>
          <input className="field" placeholder="user_zh / 13800000000" />
        </div>
        <div>
          <label className="label">{zh.login.password}</label>
          <input className="field" type="password" placeholder="••••••••" />
        </div>
        <button className="btn-primary w-full">{zh.login.submit}</button>
        <Link to="/zh" className="text-center text-sm font-semibold text-primary">
          {zh.login.toRegister}
        </Link>
      </div>

      <div className="mt-2 flex gap-3">
        <button className="btn-ghost flex-1 text-sm">{zh.login.hotline}</button>
        <button className="btn-ghost flex-1 text-sm">{zh.login.wechat}</button>
      </div>
    </div>
  );
}
