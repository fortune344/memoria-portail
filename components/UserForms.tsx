"use client";
import { useActionState, useState } from "react";
import { createUser, resetPassword, toggleUser, type UserFormState } from "@/lib/actions/users";

/** Mot de passe provisoire : affiché une seule fois, à transmettre de vive voix ou par un canal sûr. */
function Secret({ s, title }: { s: NonNullable<UserFormState["created"]>; title: string }) {
  const [copied, setCopied] = useState(false);
  const first = s.name?.split(" ")[0] ?? "La personne";
  return (
    <div role="status" className="card mt-3 border-[#c2cfee] p-4 text-left">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="display text-[16px]">{title}</p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f1d48a] bg-warn-soft px-2.5 py-0.5 text-[12px] font-semibold text-warn">
          <span aria-hidden className="text-[8px]">■</span> affiché une seule fois
        </span>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <code className="shrink-0 self-start whitespace-nowrap rounded-lg border border-dashed border-line-2 px-4 py-2.5 font-mono text-[18px] tracking-wide text-ink">{s.password}</code>
        <button
          type="button"
          className="btn-ghost btn-sm shrink-0"
          onClick={() => navigator.clipboard.writeText(s.password).then(() => setCopied(true))}
        >
          {copied ? "✓ Copié" : "Copier"}
        </button>
        <p className="text-[12.5px] text-ink-2">
          Pour {s.email}. Transmettez-le de vive voix ou par un canal sûr. {first} devra le changer à sa première connexion ; il ne sera plus affiché.
        </p>
      </div>
    </div>
  );
}

export function CreateUserForm({ communities }: { communities: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createUser, {});
  const [role, setRole] = useState("responsable");
  const f = state.error ? (state.fields ?? {}) : {};
  return (
    <div>
      {state.created && <Secret s={state.created} title={`Compte créé pour ${state.created.name ?? state.created.email}`} />}
      <form action={action} className="card mt-3 space-y-3 p-5">
        <h2 className="display text-[19px]">Nouveau compte</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="nu-name">Nom</label>
            <input id="nu-name" name="name" required defaultValue={f.name} className="field" autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="nu-email">E-mail</label>
            <input id="nu-email" name="email" type="email" required defaultValue={f.email} className="field" autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="nu-role">Rôle</label>
            <select id="nu-role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
              <option value="responsable">Responsable communauté</option>
              <option value="admin">Admin Institut</option>
            </select>
          </div>
          {role === "responsable" && (
            <div>
              <label className="label" htmlFor="nu-comm">Communauté</label>
              <select key={`nu-comm-${f.communityId ?? ""}`} id="nu-comm" name="communityId" required defaultValue={f.communityId ?? ""} className="field">
                <option value="">Choisir…</option>
                {communities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        {state.error && <p role="alert" className="text-[14px] text-crit-ink">{state.error}</p>}
        <p className="text-[12.5px] text-ink-3">Un mot de passe provisoire est créé ; la personne choisit le sien à sa première connexion.</p>
        <button className="btn-primary btn-sm" disabled={pending}>{pending ? "Création…" : "Créer le compte"}</button>
      </form>
    </div>
  );
}

export function ResetPasswordButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(resetPassword, {});
  return (
    <form action={action} className="contents">
      <input type="hidden" name="id" value={id} />
      <button className="btn-ghost btn-sm" disabled={pending}>{pending ? "…" : "Nouveau mot de passe"}</button>
      {state.error && <p role="alert" className="basis-full text-right text-[12.5px] text-crit-ink">{state.error}</p>}
      {state.created && (
        <div className="basis-full">
          <Secret s={state.created} title={`Nouveau mot de passe pour ${state.created.name ?? state.created.email}`} />
        </div>
      )}
    </form>
  );
}

export function ToggleUserButton({ id, active }: { id: string; active: boolean }) {
  const [state, action, pending] = useActionState(toggleUser, {});
  return (
    <form action={action} className="contents">
      <input type="hidden" name="id" value={id} />
      <button className={active ? "btn-danger btn-sm" : "btn-ghost btn-sm"} disabled={pending}>
        {pending ? "…" : active ? "Désactiver" : "Réactiver"}
      </button>
      {state.error && <p role="alert" className="basis-full text-right text-[12.5px] text-crit-ink">{state.error}</p>}
    </form>
  );
}
