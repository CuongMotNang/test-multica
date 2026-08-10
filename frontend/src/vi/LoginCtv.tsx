import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage } from "./mockApi";
import { vi } from "./strings";

export default function LoginCtv() {
  const nav = useNavigate();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const canSubmit = account.trim().length > 0 && password.length > 0 && !busy;

  const submit = async () => {
    setErr("");
    setBusy(true);
    try {
      await api.login(account.trim(), password);
      nav("/ctv/app", { replace: true });
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col px-6 pb-8 pt-6">
      <div className="flex flex-col items-center gap-2 pt-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary font-display text-2xl font-bold text-white">
          X
        </div>
        <div className="font-display text-xl font-bold">{vi.appName}</div>
        <div className="text-sm text-muted">{vi.tagline}</div>
      </div>

      <form
        className="mt-6 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div>
          <label className="label">{vi.login.account}</label>
          <input
            className="field"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder="0912 345 678"
            inputMode="tel"
            autoComplete="username"
          />
        </div>
        <div>
          <label className="label">{vi.login.password}</label>
          <input
            className="field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>
        {err && <p className="rounded-2xl bg-st-cancelled/10 px-3 py-2 text-xs font-semibold text-st-cancelled">{err}</p>}
        <div className="text-right text-sm font-semibold text-primary">{vi.login.forgot}</div>
        <button className="btn-primary w-full" disabled={!canSubmit} onClick={submit}>
          {busy ? "Đang đăng nhập…" : vi.login.submit}
        </button>
        <button type="button" className="text-center text-xs font-semibold text-primary" onClick={() => nav("/ctv/register")}>
          {vi.login.register}
        </button>
        <p className="text-center text-xs text-muted">{vi.login.hint}</p>
      </form>

      <div className="mt-auto flex gap-3 pt-6">
        <button className="btn-ghost flex-1 text-sm">{vi.login.hotline}</button>
        <button className="btn-ghost flex-1 text-sm">{vi.login.zalo}</button>
      </div>
    </div>
  );
}
