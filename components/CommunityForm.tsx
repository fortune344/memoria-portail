"use client";
import { useActionState } from "react";
import type { FormState } from "@/lib/actions/communities";
import type { Community } from "@/db/schema";

export function CommunityForm({
  action,
  community,
  isAdmin,
  submitLabel,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  community?: Community;
  isAdmin: boolean;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v = (k: keyof Community) => state.fields?.[k as string] ?? (community?.[k] != null ? String(community[k]) : "");
  return (
    <form action={formAction} className="card space-y-5 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <div>
          <label className="label" htmlFor="name">Nom de la communauté *</label>
          <input id="name" name="name" required defaultValue={v("name")} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="acronym">Sigle</label>
          <input id="acronym" name="acronym" defaultValue={v("acronym")} className="field" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Présentation</label>
        <textarea id="description" name="description" rows={4} defaultValue={v("description")} className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="themes">Thématiques (séparées par des virgules)</label>
          <input id="themes" name="themes" defaultValue={v("themes")} placeholder="Développement web, Data, IA" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="quartier">Quartier / ville</label>
          <input id="quartier" name="quartier" defaultValue={v("quartier")} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="foundedYear">Année de création</label>
          <input id="foundedYear" name="foundedYear" type="number" inputMode="numeric" defaultValue={v("foundedYear")} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="website">Site web</label>
          <input id="website" name="website" type="url" defaultValue={v("website")} placeholder="https://" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="contactEmail">E-mail de contact générique</label>
          <input id="contactEmail" name="contactEmail" type="email" defaultValue={v("contactEmail")} placeholder="contact@…" className="field" />
          <p className="mt-1 text-[12px] text-ink-3">Adresse de la communauté, pas d&apos;une personne (affichée publiquement).</p>
        </div>
        <div>
          <label className="label" htmlFor="status">Statut</label>
          <select id="status" name="status" defaultValue={v("status") || "active"} className="field" disabled={!isAdmin}>
            <option value="active">Active</option>
            <option value="en_veille">En veille</option>
            <option value="archivee">Archivée</option>
          </select>
          {!isAdmin && <input type="hidden" name="status" value={v("status") || "active"} />}
        </div>
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-line bg-plane p-3 text-[14px]">
        <input type="checkbox" name="isPublic" defaultChecked={community ? community.isPublic : true} className="mt-1 h-4 w-4 accent-ink" />
        <span>
          <span className="font-medium">Visible sur le portail public</span>
          <span className="block text-[13px] text-ink-2">Nom, présentation et événements publics. Les référents ne sont jamais publiés.</span>
        </span>
      </label>
      {state.error && <p role="alert" className="rounded-lg border border-crit/25 bg-crit/10 px-3 py-2 text-[14px] text-crit-ink">{state.error}</p>}
      <div className="flex justify-end">
        <button className="btn-primary" disabled={pending}>{pending ? "Enregistrement…" : submitLabel}</button>
      </div>
    </form>
  );
}
