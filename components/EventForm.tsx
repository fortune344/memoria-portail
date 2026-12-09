"use client";
import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/lib/actions/communities";
import { Dictation } from "@/components/Dictation";
import { readStream } from "@/components/stream";

type Ev = {
  communityId: string;
  title: string;
  type: string;
  startsAt: Date | string;
  endsAt: Date | string | null;
  venue: string;
  status: string;
  participantsTotal: number;
  participantsYouth: number;
  participantsWomen: number;
  summary: string;
  report: string | null;
  isPublic: boolean;
};

const VENUES = ["IFT — Salle de conférence", "IFT — Médiathèque", "IFT — Espace numérique", "IFT — Auditorium", "IFT — Jardin"];

export function EventForm({
  action,
  event,
  communities,
  defaultCommunityId,
  submitLabel,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  event?: Ev;
  communities: { id: string; name: string }[];
  defaultCommunityId?: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const f = state.fields;
  const start = event ? new Date(event.startsAt) : null;
  const dur = event?.endsAt && start ? Math.round(((new Date(event.endsAt).getTime() - start.getTime()) / 3600000) * 2) / 2 : 3;
  const [status, setStatus] = useState(f?.status ?? event?.status ?? "planifie");
  const [report, setReport] = useState(f?.report ?? event?.report ?? "");
  const [notes, setNotes] = useState("");
  const [aiUsed, setAiUsed] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<string | null>(null);

  async function draftReport() {
    if (!formRef.current) return;
    setAiError(null);
    const fd = new FormData(formRef.current);
    const body = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
    if (notes.trim().length < 10) {
      setAiError("Dictez ou saisissez d'abord quelques notes sur le déroulé.");
      return;
    }
    setAiBusy(true);
    setReport("");
    try {
      const res = await fetch("/api/ia/compte-rendu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, notes }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Erreur");
      }
      setAiMode(res.headers.get("X-Memoria-AI"));
      await readStream(res.body, (t) => setReport((r) => r + t));
      setAiUsed(true);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setAiBusy(false);
    }
  }

  const val = (k: string, d: string | number | undefined) => f?.[k] ?? (d != null ? String(d) : "");

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <input type="hidden" name="reportByAi" value={aiUsed ? "1" : "0"} />
      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-[15px] font-semibold">Informations</h2>
        <div>
          <label className="label" htmlFor="title">Titre *</label>
          <input id="title" name="title" required defaultValue={val("title", event?.title)} className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="communityId">Communauté *</label>
            <select id="communityId" name="communityId" defaultValue={val("communityId", event?.communityId ?? defaultCommunityId)} className="field" required>
              {communities.length > 1 && <option value="">Choisir…</option>}
              {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="type">Format *</label>
            <select id="type" name="type" defaultValue={val("type", event?.type ?? "atelier")} className="field">
              <option value="atelier">Atelier</option>
              <option value="meetup">Meetup</option>
              <option value="formation">Formation</option>
              <option value="hackathon">Hackathon</option>
              <option value="conference">Conférence</option>
              <option value="autre">Autre</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="date">Date *</label>
            <input id="date" name="date" type="date" required defaultValue={val("date", start?.toISOString().slice(0, 10))} className="field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="time">Heure</label>
              <input id="time" name="time" type="time" required defaultValue={val("time", start ? start.toISOString().slice(11, 16) : "15:00")} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="durationH">Durée (h)</label>
              <input id="durationH" name="durationH" type="number" step="0.5" min="0.5" defaultValue={val("durationH", dur)} className="field" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="venue">Lieu</label>
            <input id="venue" name="venue" list="venues" defaultValue={val("venue", event?.venue ?? VENUES[0])} className="field" />
            <datalist id="venues">{VENUES.map((v) => <option key={v} value={v} />)}</datalist>
          </div>
          <div>
            <label className="label" htmlFor="status">Statut</label>
            <select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="field">
              <option value="planifie">Planifié</option>
              <option value="realise">Réalisé</option>
              <option value="annule">Annulé</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="summary">Résumé public (une ou deux phrases)</label>
          <textarea id="summary" name="summary" rows={2} defaultValue={val("summary", event?.summary)} className="field" />
        </div>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" name="isPublic" defaultChecked={event ? event.isPublic : true} className="h-4 w-4 accent-ink" />
          Afficher sur le portail public
        </label>
      </section>

      <section className={`card space-y-4 p-5 sm:p-6 ${status === "realise" ? "" : "opacity-60"}`}>
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">Participation</h2>
          <p className="text-[12px] text-ink-3">Chiffres agrégés uniquement — aucune liste nominative.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label" htmlFor="participantsTotal">Total</label>
            <input id="participantsTotal" name="participantsTotal" type="number" min="0" inputMode="numeric" defaultValue={val("participantsTotal", event?.participantsTotal ?? 0)} className="field tnum" />
          </div>
          <div>
            <label className="label" htmlFor="participantsYouth">Jeunes 15–35</label>
            <input id="participantsYouth" name="participantsYouth" type="number" min="0" inputMode="numeric" defaultValue={val("participantsYouth", event?.participantsYouth ?? 0)} className="field tnum" />
          </div>
          <div>
            <label className="label" htmlFor="participantsWomen">Femmes</label>
            <input id="participantsWomen" name="participantsWomen" type="number" min="0" inputMode="numeric" defaultValue={val("participantsWomen", event?.participantsWomen ?? 0)} className="field tnum" />
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold">Compte rendu</h2>
            <span className="text-[12px] text-ink-3">Markdown accepté</span>
          </div>
          <div className="rounded-xl border border-line bg-plane p-3 sm:p-4">
            <p className="mb-2 text-[14px] font-medium">✦ Rédaction assistée</p>
            <p className="mb-3 text-[13px] text-ink-2">
              Dictez vos notes en sortant de l&apos;atelier (ou tapez-les en vrac) : l&apos;IA les met en forme en compte rendu structuré, que vous relisez avant d&apos;enregistrer.
            </p>
            <Dictation value={notes} onChange={setNotes} placeholder="Ex. : on a commencé vers 15 h avec une démo de React, ensuite exercices en binômes, beaucoup de lycéennes, problème de connexion à la fin, ils veulent une suite en janvier…" />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={draftReport} disabled={aiBusy} className="btn-primary btn-sm">
                {aiBusy ? "Rédaction en cours…" : "Rédiger le compte rendu"}
              </button>
              {aiMode === "repli" && <span className="text-[12px] text-warn-ink">▲ IA non configurée : mise en forme simple</span>}
              {aiError && <span role="alert" className="text-[13px] text-crit-ink">{aiError}</span>}
            </div>
          </div>
          <textarea
            name="report"
            rows={12}
            value={report}
            onChange={(e) => setReport(e.target.value)}
            className="field font-mono text-[13px] leading-relaxed"
            placeholder="## Déroulé&#10;- …"
          />
          {aiUsed && <p className="text-[12px] text-ink-3">Brouillon rédigé par l&apos;IA à partir de vos notes : relisez-le avant d&apos;enregistrer.</p>}
        </div>
      </section>

      {state.error && <p role="alert" className="rounded-lg border border-crit/25 bg-crit/10 px-3 py-2 text-[14px] text-crit-ink">{state.error}</p>}
      <div className="sticky bottom-[72px] z-20 flex justify-end lg:bottom-4">
        <button className="btn-primary shadow-lg" disabled={pending}>{pending ? "Enregistrement…" : submitLabel}</button>
      </div>
    </form>
  );
}
