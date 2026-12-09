"use client";
import { useActionState, useRef } from "react";
import { login, type LoginState } from "@/lib/actions/session";

const DEMO = [
  { label: "Admin Institut", email: "admin@memoria.demo", password: "Admin-IFT-2026", hint: "Tout le portail, conventions, journal" },
  { label: "Responsable communauté", email: "responsable@memoria.demo", password: "Commu-IFT-2026", hint: "Lomé JS Collective uniquement" },
];

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Adresse e-mail</label>
          <input ref={emailRef} id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input ref={pwRef} id="password" name="password" type="password" autoComplete="current-password" required className="field" />
        </div>
        {state.error && (
          <p role="alert" className="rounded-lg border border-crit/25 bg-crit/10 px-3 py-2 text-[14px] text-crit-ink">
            {state.error}
          </p>
        )}
        <button className="btn-primary w-full py-3" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </button>
      </form>

      <div className="mt-8">
        <p className="mb-2 text-[12px] font-semibold uppercase tracking-[.12em] text-ink-3">Comptes de test (jury)</p>
        <div className="grid gap-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => {
                if (emailRef.current) emailRef.current.value = d.email;
                if (pwRef.current) pwRef.current.value = d.password;
              }}
              className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-left transition-colors hover:border-ink"
            >
              <span className="block text-[14px] font-semibold">{d.label}</span>
              <span className="block text-[12px] text-ink-2">
                {d.email} · <span className="font-mono">{d.password}</span>
              </span>
              <span className="block text-[12px] text-ink-3">{d.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
