"use client";
import { useActionState, useState } from "react";
import { createUser, resetPassword, type UserFormState } from "@/lib/actions/users";

function Secret({ s }: { s: NonNullable<UserFormState["created"]> }) {
  return (
    <div className="mt-3 rounded-lg border border-good/30 bg-good/10 p-3 text-[14px]">
      <p className="font-semibold text-good-ink">✓ Identifiants à transmettre (affichés une seule fois)</p>
      <p className="mt-1 font-mono text-[13px]">{s.email}<br />{s.password}</p>
      <p className="mt-1 text-[12px] text-ink-2">Transmettez-les par un canal sûr ; demandez à la personne de les conserver confidentiellement.</p>
    </div>
  );
}

export function CreateUserForm({ communities }: { communities: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createUser, {});
  const [role, setRole] = useState("responsable");
  return (
    <form action={action} className="card space-y-3 p-5">
      <h2 className="text-[15px] font-semibold">Nouveau compte</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Nom</label><input name="name" required className="field" /></div>
        <div><label className="label">E-mail</label><input name="email" type="email" required className="field" /></div>
        <div>
          <label className="label">Rôle</label>
          <select name="role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
            <option value="responsable">Responsable communauté</option>
            <option value="admin">Admin Institut</option>
          </select>
        </div>
        {role === "responsable" && (
          <div>
            <label className="label">Communauté</label>
            <select name="communityId" required className="field">
              <option value="">Choisir…</option>
              {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </div>
      {state.error && <p role="alert" className="text-[14px] text-crit-ink">{state.error}</p>}
      {state.created && <Secret s={state.created} />}
      <button className="btn-primary btn-sm" disabled={pending}>Créer le compte</button>
    </form>
  );
}

export function ResetPasswordButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(resetPassword, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="text-[12px] text-ink-2 underline-offset-2 hover:underline" disabled={pending}>Nouveau mot de passe</button>
      {state.created && <Secret s={state.created} />}
    </form>
  );
}
