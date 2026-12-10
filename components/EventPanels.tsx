"use client";
import { useActionState, useState } from "react";
import type { FormState } from "@/lib/actions/communities";
import { Dictation } from "@/components/Dictation";
import { readStream } from "@/components/stream";

type Action = (s: FormState, f: FormData) => Promise<FormState>;

function Feedback({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-lg border border-crit/25 bg-crit-soft px-3 py-2 text-[14px] text-crit">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="text-[13px] font-semibold text-good">
        ● {state.ok}
      </p>
    );
  return null;
}

/** Onglet « Jour J » : saisie manuelle des chiffres déclarés (si le QR n'a pas servi, ou en complément). */
export function CountsForm({
  action,
  initial,
  measured,
}: {
  action: Action;
  initial: { total: number; youth: number; women: number };
  measured: number;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const f = state.fields;
  const v = (k: string, d: number) => f?.[k] ?? String(d);
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label" htmlFor="participantsTotal">Total</label>
          <input id="participantsTotal" name="participantsTotal" type="number" min="0" inputMode="numeric" required defaultValue={v("participantsTotal", initial.total)} className="field tnum" />
        </div>
        <div>
          <label className="label" htmlFor="participantsYouth">Jeunes 15–35</label>
          <input id="participantsYouth" name="participantsYouth" type="number" min="0" inputMode="numeric" required defaultValue={v("participantsYouth", initial.youth)} className="field tnum" />
        </div>
        <div>
          <label className="label" htmlFor="participantsWomen">Femmes</label>
          <input id="participantsWomen" name="participantsWomen" type="number" min="0" inputMode="numeric" required defaultValue={v("participantsWomen", initial.women)} className="field tnum" />
        </div>
      </div>
      <p className="text-[13px] text-ink-2">
        Chiffres agrégés uniquement, aucune liste nominative.
        {measured > 0 &&
          ` ${measured} présence${measured > 1 ? "s" : ""} déjà comptée${measured > 1 ? "s" : ""} par QR : Mémoria retient le plus grand des deux totaux.`}
      </p>
      <Feedback state={state} />
      <div className="flex justify-end border-t border-line pt-4">
        <button className="btn-primary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer les chiffres"}</button>
      </div>
    </form>
  );
}

/** Onglet « Après » : compte rendu écrit, ou dicté puis mis en forme par l'IA — toujours relu avant d'enregistrer. */
export function ReportEditor({
  action,
  initial,
  context,
}: {
  action: Action;
  initial: string;
  context: { communityId: string; title: string; type: string; date: string; venue: string; participantsTotal: number; participantsYouth: number; participantsWomen: number };
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [report, setReport] = useState(state.fields?.report ?? initial);
  const [notes, setNotes] = useState("");
  const [aiUsed, setAiUsed] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<string | null>(null);

  async function draft() {
    setAiError(null);
    if (notes.trim().length < 10) {
      setAiError("Dictez ou saisissez d'abord quelques notes sur le déroulé.");
      return;
    }
    setAiBusy(true);
    const before = report;
    setReport("");
    try {
      const res = await fetch("/api/ia/compte-rendu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...context, notes }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "La rédaction a échoué. Réessayez.");
      }
      const mode = res.headers.get("X-Memoria-AI");
      setAiMode(mode);
      await readStream(res.body, (t) => setReport((r) => r + t));
      // Le compte rendu n'est marqué « rédigé par l'IA » que si une IA l'a réellement rédigé.
      setAiUsed(mode === "claude" || mode === "gemini");
    } catch (e) {
      setReport(before);
      setAiError(e instanceof Error ? e.message : "La rédaction a échoué. Réessayez.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="reportByAi" value={aiUsed ? "1" : "0"} />
      <div className="rounded-xl border border-[#c2cfee] bg-accent-soft/50 p-4">
        <p className="kicker mb-1 text-accent">✦ Dictez, l&apos;IA rédige</p>
        <p className="mb-3 text-[13.5px] text-ink-2">
          Racontez l&apos;événement comme à un collègue, ou tapez vos notes en vrac. Les chiffres déclarés sont repris tels quels ; aucune personne n&apos;est nommée.
        </p>
        <Dictation
          value={notes}
          onChange={setNotes}
          placeholder="Ex. : on a commencé vers 15 h avec une démo, ensuite exercices en binômes, beaucoup de lycéennes, coupure réseau à la fin, ils veulent une suite en janvier…"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={draft} disabled={aiBusy} className="btn-accent btn-sm">
            {aiBusy ? "Rédaction en cours…" : "Rédiger le compte rendu"}
          </button>
          {aiMode === "repli" && <span className="text-[12px] text-warn">▲ Rédigé sans IA (assistant non configuré) : mise en forme simple</span>}
          {aiError && (
            <span role="alert" className="text-[13px] text-crit">
              {aiError}
            </span>
          )}
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <label className="label mb-0" htmlFor="report">Compte rendu</label>
          <span className="text-[12px] text-ink-3">Markdown accepté · relisez avant d&apos;enregistrer</span>
        </div>
        <textarea
          id="report"
          name="report"
          rows={14}
          value={report}
          onChange={(e) => setReport(e.target.value)}
          className="field font-mono text-[13px] leading-relaxed"
          placeholder={"## Déroulé\n- …"}
        />
        {aiUsed && <p className="mt-1.5 text-[12px] text-ink-3">Brouillon rédigé par l&apos;IA à partir de vos notes : relisez-le avant d&apos;enregistrer.</p>}
      </div>
      <Feedback state={state} />
      <div className="flex justify-end border-t border-line pt-4">
        <button className="btn-primary" disabled={pending || aiBusy}>{pending ? "Enregistrement…" : "Enregistrer le compte rendu"}</button>
      </div>
    </form>
  );
}
