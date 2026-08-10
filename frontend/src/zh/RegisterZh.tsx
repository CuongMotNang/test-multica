import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage } from "../lib/api";
import { zh } from "./strings";

export default function RegisterZh() {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const mismatch = useMemo(() => confirm.length > 0 && password !== confirm, [password, confirm]);
  const canSubmit =
    username.trim().length >= 3 && phone.trim().length >= 8 && password.length >= 4 && !mismatch && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    try {
      await api.register({
        username: username.trim(),
        phone: phone.trim(),
        password,
        confirmPassword: confirm,
        fullName: fullName.trim() || undefined,
        accountType: "CUSTOMER_ZH",
        preferredLang: "ZH",
      });
      nav("/zh", { replace: true });
    } catch (err) {
      setError(zh.register.error + " (" + errorMessage(err) + ")");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 px-6 pb-8 pt-6">
      <div className="flex flex-col items-center gap-2 pt-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-white font-display text-2xl">车</div>
        <div className="font-display text-xl font-bold">{zh.register.title}</div>
        <div className="text-sm text-muted">{zh.register.hint}</div>
      </div>

      <form className="flex flex-col gap-4 pt-2" onSubmit={submit}>
        <div>
          <label className="label">{zh.register.username} *</label>
          <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="user_zh" autoComplete="username" />
        </div>
        <div>
          <label className="label">{zh.register.phone} *</label>
          <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="13800000000" inputMode="tel" />
        </div>
        <div>
          <label className="label">{zh.register.fullName}</label>
          <input className="field" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="张伟" />
        </div>
        <div>
          <label className="label">{zh.register.password} *</label>
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </div>
        <div>
          <label className="label">{zh.register.confirm} *</label>
          <input className="field" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </div>
        {mismatch && <p className="rounded-xl bg-st-cancelled/10 px-3 py-2 text-xs font-medium text-st-cancelled">{zh.register.mismatch}</p>}
        {error && <p className="rounded-xl bg-st-cancelled/10 px-3 py-2 text-xs font-medium text-st-cancelled">{error}</p>}
        <button className="btn-primary w-full" disabled={!canSubmit}>
          {busy ? "…" : zh.register.submit}
        </button>
      </form>
    </div>
  );
}
