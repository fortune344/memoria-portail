"use client";
import { useActionState } from "react";
import type { FormState } from "@/lib/actions/communities";
import { DateField, TimeField } from "@/components/DateField";

type Ev = {
  communityId: string;
  title: string;
  type: string;
  startsAt: Date | string;
  endsAt: Date | string | null;
  venue: string;
  status: string;
  summary: string;
  isPublic: boolean;
};

const VENUES = ["Salle de conférence", "Médiathèque", "Espace numérique", "Auditorium", "Jardin"];
const TYPES: [string, string][] = [
  ["atelier", "Atelier"],
  ["meetup", "Meetup"],
  ["formation", "Formation"],
  ["hackathon", "Hackathon"],
  ["conference", "Conférence"],
  ["autre", "Autre"],
];

/**
 * Informations d'un événement.
 * - Création (sans `event`) : formulaire court — titre, communauté, format, date, heure, lieu.
 * - Modification (onglet « Avant ») : ajoute la durée, le statut, le résumé public et la visibilité.
 * Les chiffres (Jour J) et le compte rendu (Après) se saisissent sur la fiche.
 */
export function EventForm({
  action,
  event,
  communities,
  defaultCommunityId,
  submitLabel,
  cancelHref,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  event?: Ev;
  communities: { id: string; name: string }[];
  defaultCommunityId?: string;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const f = state.fields;
  const start = event ? new Date(event.startsAt) : null;
  const dur = event?.endsAt && start ? Math.round(((new Date(event.endsAt).getTime() - start.getTime()) / 3600000) * 2) / 2 : 3;
  const val = (k: string, d: string | number | undefined) => f?.[k] ?? (d != null ? String(d) : "");
  const full = Boolean(event);
  // Un <select> n'applique defaultValue qu'à son montage : la clé le remonte avec la saisie renvoyée après une erreur.

  return (
    <form action={formAction} className="card space-y-4 p-5 sm:p-6">
      <div>
        <label className="label" htmlFor="title">Titre *</label>
        <input id="title" name="title" required maxLength={160} defaultValue={val("title", event?.title)} className="field" placeholder="Ex. : Atelier TypeScript pour débutants" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="communityId">Communauté *</label>
          <select key={`c-${val("communityId", event?.communityId ?? defaultCommunityId)}`} id="communityId" name="communityId" defaultValue={val("communityId", event?.communityId ?? defaultCommunityId)} className="field" required>
            {communities.length > 1 && <option value="">Choisir…</option>}
            {communities.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="type">Format *</label>
          <select key={`t-${val("type", event?.type ?? "atelier")}`} id="type" name="type" defaultValue={val("type", event?.type ?? "atelier")} className="field">
            {TYPES.map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <DateField name="date" label="Date" required defaultValue={val("date", start?.toISOString().slice(0, 10))} />
        <div className="grid grid-cols-2 gap-3">
          <TimeField name="time" label="Heure" required defaultValue={val("time", start ? start.toISOString().slice(11, 16) : "15:00")} />
          <div>
            <label className="label" htmlFor="durationH">Durée (h)</label>
            <input id="durationH" name="durationH" type="number" step="0.5" min="0.5" max="72" inputMode="decimal" defaultValue={val("durationH", dur)} className="field tnum" />
          </div>
        </div>
        <div className={full ? "" : "sm:col-span-2"}>
          <label className="label" htmlFor="venue">Lieu *</label>
          <input id="venue" name="venue" list="venues" required defaultValue={val("venue", event?.venue ?? VENUES[0])} className="field" />
          <datalist id="venues">
            {VENUES.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </div>
        {full && (
          <div>
            <label className="label" htmlFor="status">Statut</label>
            <select key={`s-${val("status", event?.status)}`} id="status" name="status" defaultValue={val("status", event?.status)} className="field">
              <option value="planifie">Planifié</option>
              <option value="realise">Réalisé</option>
              <option value="annule">Annulé</option>
            </select>
          </div>
        )}
      </div>
      {full && (
        <>
          <div>
            <label className="label" htmlFor="summary">Résumé public (une ou deux phrases)</label>
            <textarea id="summary" name="summary" rows={2} maxLength={1000} defaultValue={val("summary", event?.summary)} className="field" />
          </div>
          <label className="flex min-h-[44px] items-center gap-2 text-[14px]">
            <input type="checkbox" name="isPublic" defaultChecked={f ? f.isPublic === "on" : event!.isPublic} className="h-4 w-4 accent-ink" />
            Afficher sur le portail public
          </label>
        </>
      )}
      {!full && <p className="text-[13px] text-ink-3">Les chiffres, la présence par QR et le compte rendu se complètent ensuite sur la fiche de l&apos;événement.</p>}

      {state.error && (
        <p role="alert" className="rounded-lg border border-crit/25 bg-crit-soft px-3 py-2 text-[14px] text-crit">
          {state.error}
        </p>
      )}
      {/* Barre d'actions dans le flux : elle ne recouvre jamais un champ. */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
        <a href={cancelHref} className="btn-ghost">Annuler</a>
        <button className="btn-primary" disabled={pending}>{pending ? "Enregistrement…" : submitLabel}</button>
      </div>
    </form>
  );
}
