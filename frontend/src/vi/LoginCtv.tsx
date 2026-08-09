import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { vi } from "./strings";

export default function LoginCtv() {
  const nav = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const canSubmit = phone.trim().length > 0 && password.length > 0;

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
          nav("/ctv/app");
        }}
      >
        <div>
          <label className="label">{vi.login.account}</label>
          <input
            className="field"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0912 345 678"
            inputMode="tel"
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
          />
        </div>
        <div className="text-right text-sm font-semibold text-primary">{vi.login.forgot}</div>
        <button className="btn-primary w-full" disabled={!canSubmit}>
          {vi.login.submit}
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
