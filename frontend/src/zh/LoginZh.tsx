import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../lib/api";
import { zh } from "./strings";

export default function LoginZh() {
  const nav = useNavigate();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canSubmit = account.trim().length > 0 && password.length > 0 && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    try {
      await api.login(account.trim(), password);
      nav("/zh", { replace: true });
    } catch (err) {
      setError(zh.login.error + " (" + errorMessage(err) + ")");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 px-6 pb-8 pt-6">
      <div className="flex flex-col items-center gap-2 pt-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-white font-display text-2xl">车</div>
        <div className="font-display text-xl font-bold">{zh.appName}</div>
        <div className="text-sm text-muted">{zh.tagline}</div>
      </div>

      <form className="flex flex-col gap-4 pt-2" onSubmit={submit}>
        <div>
          <label className="label">{zh.login.account}</label>
          <input className="field" value={account} onChange={(e) => setAccount(e.target.value)} placeholder="user_zh / 13800000000" autoComplete="username" />
        </div>
        <div>
          <label className="label">{zh.login.password}</label>
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
        </div>
        {error && <p className="rounded-xl bg-st-cancelled/10 px-3 py-2 text-xs font-medium text-st-cancelled">{error}</p>}
        <button className="btn-primary w-full" disabled={!canSubmit}>
          {busy ? "…" : zh.login.submit}
        </button>
        <Link to="/zh/register" className="text-center text-sm font-semibold text-primary">
          {zh.login.toRegister}
        </Link>
      </form>

      <div className="mt-2 flex gap-3">
        <button className="btn-ghost flex-1 text-sm">{zh.login.hotline}</button>
        <button className="btn-ghost flex-1 text-sm">{zh.login.wechat}</button>
      </div>
    </div>
  );
}
