"use client";
import { useActionState } from "react";
import { changePassword, type PasswordState } from "@/lib/actions/session";

export function PasswordForm({ first = false }: { first?: boolean }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {});
  return (
    <form action={action} className="card max-w-md space-y-3 p-5">
      {!first && <h2 className="text-[15px] font-semibold">Changer mon mot de passe</h2>}
      <div>
        <label className="label" htmlFor="current">{first ? "Mot de passe provisoire" : "Mot de passe actuel"}</label>
        <input id="current" name="current" type="password" autoComplete="current-password" required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="next">Nouveau mot de passe (10 caractères minimum)</label>
        <input id="next" name="next" type="password" autoComplete="new-password" minLength={10} required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirmer le nouveau mot de passe</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required className="field" />
      </div>
      {state.error && <p role="alert" className="text-[14px] text-crit-ink">{state.error}</p>}
      {state.ok && <p role="status" className="text-[14px] text-good-ink">✓ {state.ok}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Enregistrement…" : first ? "Enregistrer et entrer" : "Enregistrer"}</button>
    </form>
  );
}
