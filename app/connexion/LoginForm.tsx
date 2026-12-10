"use client";
import { useActionState, useRef } from "react";
import { login, type LoginState } from "@/lib/actions/session";
import type { DemoLoginCard } from "@/lib/demo";

export function LoginForm({ suite, cards }: { suite: string; cards: DemoLoginCard[] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <form action={action} className="space-y-4">
        {suite && <input type="hidden" name="suite" value={suite} />}
        <div>
          <label className="label" htmlFor="email">Adresse e-mail</label>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={state.email}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "login-error" : undefined}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input
            ref={pwRef}
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "login-error" : undefined}
            className="field"
          />
        </div>
        {state.error && (
          <p
            id="login-error"
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-crit/25 bg-crit-soft px-3.5 py-2 text-[13px] font-medium text-crit-ink"
          >
            <span aria-hidden="true" className="mt-[5px] size-2 shrink-0 rounded-[2px] bg-crit" />
            {state.error}
          </p>
        )}
        <button ref={submitRef} className="btn-primary w-full py-3" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </button>
      </form>
      <p className="mt-3 text-[12px] text-ink-3">
        Pas d&apos;inscription : les comptes sont créés par l&apos;Institut. Session de 8&nbsp;h.
      </p>

      {cards.length > 0 && (
        <div className="mt-7">
          <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-[.12em] text-ink-3">Comptes de test (jury)</p>
          <div className="grid gap-2">
            {cards.map((d) => (
              <button
                key={d.email}
                type="button"
                aria-label={`Entrer comme ${d.label} : remplit l'e-mail et le mot de passe`}
                onClick={() => {
                  if (emailRef.current) emailRef.current.value = d.email;
                  if (pwRef.current) pwRef.current.value = d.password;
                  submitRef.current?.focus();
                }}
                className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-ink"
              >
                <span className="block text-[13.5px] leading-6">
                  <span className="font-semibold">{d.label}</span>
                  <span className="text-ink-3"> · </span>
                  <code className="whitespace-nowrap rounded bg-plane px-1.5 py-0.5 text-[12px]">{d.email}</code>
                  <span className="text-ink-3"> · </span>
                  <code className="whitespace-nowrap rounded bg-plane px-1.5 py-0.5 text-[12px]">{d.password}</code>
                </span>
                <span className="block text-[12.5px] text-ink-3">{d.hint}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
