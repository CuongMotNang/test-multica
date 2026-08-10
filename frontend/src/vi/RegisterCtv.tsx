import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage } from "./mockApi";
import { vi } from "./strings";

export default function RegisterCtv() {
  const nav = useNavigate();
  const [f, setF] = useState({ username: "", fullName: "", phone: "", password: "", confirm: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const weak = f.password.length > 0 && f.password.length < 8;
  const mismatch = f.confirm.length > 0 && f.confirm !== f.password;
  const canSubmit =
    f.username.trim().length > 0 && f.phone.trim().length >= 8 && f.fullName.trim().length > 0 && !weak && !mismatch && !busy;

  const submit = async () => {
    setErr("");
    setBusy(true);
    try {
      await api.register({
        username: f.username.trim(),
        phone: f.phone.trim(),
        password: f.password,
        confirmPassword: f.confirm,
        fullName: f.fullName.trim(),
        accountType: "CTV",
        preferredLang: "VI",
      });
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
        <div className="font-display text-xl font-bold">{vi.register.title}</div>
        <div className="text-sm text-muted">{vi.register.subtitle}</div>
      </div>

      <form
        className="mt-6 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div>
          <label className="label">{vi.register.fullName} *</label>
          <input className="field" value={f.fullName} onChange={set("fullName")} placeholder="Nguyễn Văn Minh" autoComplete="name" />
        </div>
        <div>
          <label className="label">{vi.register.username} *</label>
          <input className="field" value={f.username} onChange={set("username")} placeholder="minhctv" autoComplete="username" />
        </div>
        <div>
          <label className="label">{vi.register.phone} *</label>
          <input className="field" value={f.phone} onChange={set("phone")} placeholder="0912 345 678" inputMode="tel" autoComplete="tel" />
        </div>
        <div>
          <label className="label">{vi.register.password} *</label>
          <input className="field" type="password" value={f.password} onChange={set("password")} autoComplete="new-password" />
          {weak && <p className="mt-1 text-xs font-semibold text-st-cancelled">{vi.register.weak}</p>}
        </div>
        <div>
          <label className="label">{vi.register.confirm} *</label>
          <input className="field" type="password" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" />
          {mismatch && <p className="mt-1 text-xs font-semibold text-st-cancelled">{vi.register.mismatch}</p>}
        </div>
        {err && <p className="rounded-2xl bg-st-cancelled/10 px-3 py-2 text-xs font-semibold text-st-cancelled">{err}</p>}
        <button className="btn-primary w-full" disabled={!canSubmit} onClick={submit}>
          {busy ? "Đang đăng ký…" : vi.register.submit}
        </button>
        <button type="button" className="text-center text-xs font-semibold text-primary" onClick={() => nav("/ctv/login")}>
          {vi.register.back}
        </button>
      </form>
    </div>
  );
}
