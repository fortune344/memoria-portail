"use client";
import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/lib/actions/communities";
import { DateField } from "@/components/DateField";

type Values = Record<string, string>;

const FIELDS = [
  "reference", "communityId", "title", "object", "signedOn", "startsOn", "endsOn", "renewal", "noticeDays",
  "amountFcfa", "obligationsIft", "obligationsCommunity", "commitmentEventsPerYear", "signatoryIft", "signatoryCommunity", "terminatedOn", "notes",
] as const;

type Extraction = {
  title: string;
  reference: string | null;
  communityName: string | null;
  object: string;
  signedOn: string | null;
  startsOn: string | null;
  endsOn: string | null;
  renewal: string;
  noticeDays: number | null;
  amountFcfa: number | null;
  obligationsIft: string;
  obligationsCommunity: string;
  commitmentEventsPerYear?: number | null;
  signatoryIft: string | null;
  signatoryCommunity: string | null;
  confidence: string;
  warnings: string[];
};

export function ConventionForm({
  action,
  initial,
  communities,
  submitLabel,
  aiAvailable,
  showScan,
  scanBlocked = false,
  freeTier = false,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  initial: Values;
  communities: { id: string; name: string }[];
  submitLabel: string;
  aiAvailable: boolean;
  showScan: boolean;
  /** L'Institut a désactivé l'envoi des conventions à l'IA : saisie manuelle, scan joint tel quel. */
  scanBlocked?: boolean;
  /** Le fournisseur actif est une offre gratuite (Gemini) : le document peut être conservé et relu par le fournisseur. */
  freeTier?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [v, setV] = useState<Values>(() => ({ renewal: "expresse", noticeDays: "60", ...initial }));
  const [aiFilled, setAiFilled] = useState<Set<string>>(new Set());
  const [scan, setScan] = useState<{ busy: boolean; error?: string; result?: Extraction; matched?: boolean; preview?: string }>({ busy: false });
  const fileRef = useRef<HTMLInputElement>(null);
  const values = state.fields ? { ...v, ...state.fields } : v;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setV((o) => ({ ...o, [k]: e.target.value }));
    setAiFilled((s) => { const n = new Set(s); n.delete(k); return n; });
  };
  const setDate = (k: string) => (iso: string) => {
    setV((o) => ({ ...o, [k]: iso }));
    setAiFilled((s) => { const n = new Set(s); n.delete(k); return n; });
  };

  async function readDocument(file: File) {
    setScan({ busy: true, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined });
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/ia/convention", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Lecture impossible");
      const d: Extraction = j.data;
      const next: Values = {
        title: d.title,
        reference: d.reference ?? "",
        object: d.object,
        signedOn: d.signedOn ?? "",
        startsOn: d.startsOn ?? "",
        endsOn: d.endsOn ?? "",
        renewal: d.renewal,
        noticeDays: d.noticeDays != null ? String(d.noticeDays) : "",
        amountFcfa: d.amountFcfa != null ? String(d.amountFcfa) : "",
        obligationsIft: d.obligationsIft,
        obligationsCommunity: d.obligationsCommunity,
        commitmentEventsPerYear: d.commitmentEventsPerYear != null ? String(d.commitmentEventsPerYear) : "",
        signatoryIft: d.signatoryIft ?? "",
        signatoryCommunity: d.signatoryCommunity ?? "",
        ...(j.communityId ? { communityId: j.communityId } : {}),
      };
      const filled = Object.entries(next).filter(([, x]) => x !== "").map(([k]) => k);
      setV((o) => ({ ...o, ...Object.fromEntries(Object.entries(next).filter(([, x]) => x !== "")) }));
      setAiFilled(new Set(filled));
      setScan((s) => ({ ...s, busy: false, result: d, matched: Boolean(j.communityId) }));
    } catch (e) {
      setScan((s) => ({ ...s, busy: false, error: e instanceof Error ? e.message : "Erreur" }));
    }
  }

  const cls = (k: string) => `field ${aiFilled.has(k) ? "!border-[#6a4ce2] bg-[#f4f1fe]" : ""}`;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="aiExtracted" value={scan.result ? "1" : "0"} />
      {showScan && scanBlocked && (
        <section className="card flex gap-3 px-5 py-4">
          <span aria-hidden className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md bg-plane text-[14px] text-ink-2">🔒</span>
          <div>
            <p className="font-semibold">Lecture par l&apos;IA désactivée pour les conventions</p>
            <p className="mt-0.5 text-[13.5px] text-ink-2">
              L&apos;Institut a choisi de ne pas envoyer ses conventions à un service d&apos;IA. Saisissez les champs ci-dessous ; vous pouvez joindre le scan, il reste dans le registre, visible des seuls admins.
            </p>
          </div>
        </section>
      )}
      {showScan && !scanBlocked && (
        <section className="card overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1fr_1.1fr]">
            <div className="flex flex-col justify-center gap-3 bg-ink p-6 text-white">
              <p className="text-[12px] font-semibold uppercase tracking-[.14em] text-white/50">✦ Lecture assistée par IA</p>
              <p className="text-[20px] font-semibold leading-snug">Photographiez la convention papier : les champs et les échéances se remplissent seuls.</p>
              <p className="text-[13px] text-white/60">Vous vérifiez chaque champ avant d&apos;enregistrer. Le scan est conservé dans le registre, visible des seuls admins.</p>
            </div>
            <div className="p-5">
              <label
                className={`flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                  scan.busy ? "border-[#6a4ce2] bg-[#f4f1fe]" : "border-line-2 hover:border-ink"
                }`}
              >
                {scan.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={scan.preview} alt="Aperçu du document" className={`max-h-40 rounded-md shadow ${scan.busy ? "animate-pulse" : ""}`} />
                ) : (
                  <svg viewBox="0 0 24 24" className="h-9 w-9 text-ink-3" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M4 7h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
                )}
                <span className="text-[14px] font-medium">{scan.busy ? "Lecture du document…" : "Prendre une photo ou choisir un fichier"}</span>
                <span className="text-[12px] text-ink-3">JPEG, PNG, WebP ou PDF · 8 Mo max</span>
                <input
                  ref={fileRef}
                  type="file"
                  name="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f && aiAvailable) readDocument(f);
                  }}
                />
              </label>
              {!aiAvailable && <p className="mt-2 text-[12px] text-warn-ink">▲ Aucune IA configurée : le fichier sera joint, à remplir manuellement.</p>}
              {aiAvailable && freeTier && (
                <p className="mt-2 text-[12px] text-warn-ink">
                  ▲ IA gratuite (Gemini) : Google peut conserver et faire relire le document. Pour une convention réelle et confidentielle, saisissez-la, ou utilisez une offre payante.
                </p>
              )}
              {scan.error && <p role="alert" className="mt-2 text-[13px] text-crit-ink">{scan.error}</p>}
              {scan.result && (
                <div className="mt-3 rounded-lg border border-[#6a4ce2]/30 bg-[#f4f1fe] p-3 text-[13px]">
                  <p className="font-semibold">
                    {aiFilled.size} champs pré-remplis · confiance {scan.result.confidence}
                    {scan.result.communityName && ` · signataire lu : « ${scan.result.communityName} »${scan.matched ? " (reconnu)" : " (à rattacher)"}`}
                  </p>
                  {scan.result.warnings.length > 0 && (
                    <ul className="mt-1 list-disc pl-5 text-ink-2">{scan.result.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
                  )}
                  <p className="mt-1 text-ink-2">Les champs surlignés en violet viennent de l&apos;IA : vérifiez-les.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="card space-y-4 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <div>
            <label className="label" htmlFor="reference">Référence *</label>
            <input id="reference" name="reference" required value={values.reference ?? ""} onChange={set("reference")} placeholder="IFT-CONV-2026-…" className={cls("reference")} />
          </div>
          <div>
            <label className="label" htmlFor="communityId">Communauté signataire *</label>
            <select id="communityId" name="communityId" required value={values.communityId ?? ""} onChange={set("communityId")} className={cls("communityId")}>
              <option value="">Choisir…</option>
              {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="title">Intitulé *</label>
          <input id="title" name="title" required value={values.title ?? ""} onChange={set("title")} className={cls("title")} />
        </div>
        <div>
          <label className="label" htmlFor="object">Objet</label>
          <textarea id="object" name="object" rows={3} value={values.object ?? ""} onChange={set("object")} className={cls("object")} />
        </div>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-[15px] font-semibold">Dates et échéances</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <DateField name="signedOn" label="Signée le" value={values.signedOn ?? ""} onChange={setDate("signedOn")} />
          <DateField name="startsOn" label="Prise d'effet" required value={values.startsOn ?? ""} onChange={setDate("startsOn")} />
          <DateField name="endsOn" label="Échéance" required value={values.endsOn ?? ""} onChange={setDate("endsOn")} />
          <div>
            <label className="label" htmlFor="renewal">Renouvellement</label>
            <select id="renewal" name="renewal" value={values.renewal ?? "expresse"} onChange={set("renewal")} className={cls("renewal")}>
              <option value="expresse">Renouvellement exprès</option>
              <option value="tacite">Tacite reconduction</option>
              <option value="aucun">Sans renouvellement</option>
            </select>
          </div>
          <div><label className="label" htmlFor="noticeDays">Préavis (jours)</label><input id="noticeDays" name="noticeDays" type="number" min="0" value={values.noticeDays ?? ""} onChange={set("noticeDays")} className={cls("noticeDays")} /></div>
          <DateField name="terminatedOn" label="Résiliée le" value={values.terminatedOn ?? ""} onChange={setDate("terminatedOn")} />
        </div>
        <p className="text-[12px] text-ink-3">Une alerte apparaît sur le tableau de bord à l&apos;approche de la date limite (échéance moins le préavis).</p>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-[15px] font-semibold">Engagements</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="obligationsIft">De l&apos;Institut</label><textarea id="obligationsIft" name="obligationsIft" rows={4} value={values.obligationsIft ?? ""} onChange={set("obligationsIft")} className={cls("obligationsIft")} /></div>
          <div><label className="label" htmlFor="obligationsCommunity">De la communauté</label><textarea id="obligationsCommunity" name="obligationsCommunity" rows={4} value={values.obligationsCommunity ?? ""} onChange={set("obligationsCommunity")} className={cls("obligationsCommunity")} /></div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="commitmentEventsPerYear">Engagement : nombre d&apos;événements par an</label>
            <input
              id="commitmentEventsPerYear"
              name="commitmentEventsPerYear"
              type="number"
              inputMode="numeric"
              min="1"
              max="366"
              value={values.commitmentEventsPerYear ?? ""}
              onChange={set("commitmentEventsPerYear")}
              aria-describedby="commitment-aide"
              className={`${cls("commitmentEventsPerYear")} sm:max-w-[200px]`}
            />
            <p id="commitment-aide" className="mt-1 text-[12px] text-ink-3">
              Laissez vide s&apos;il n&apos;y en a pas. Mémoria compte les événements réalisés par la communauté, d&apos;une date anniversaire de la prise d&apos;effet à la suivante.
            </p>
          </div>
          <div><label className="label" htmlFor="signatoryIft">Signataire IFT (fonction)</label><input id="signatoryIft" name="signatoryIft" value={values.signatoryIft ?? ""} onChange={set("signatoryIft")} className={cls("signatoryIft")} /></div>
          <div><label className="label" htmlFor="signatoryCommunity">Signataire communauté (fonction)</label><input id="signatoryCommunity" name="signatoryCommunity" value={values.signatoryCommunity ?? ""} onChange={set("signatoryCommunity")} className={cls("signatoryCommunity")} /></div>
          <div><label className="label" htmlFor="amountFcfa">Montant / valorisation (FCFA)</label><input id="amountFcfa" name="amountFcfa" type="number" min="0" value={values.amountFcfa ?? ""} onChange={set("amountFcfa")} className={cls("amountFcfa")} /></div>
        </div>
        <div><label className="label" htmlFor="notes">Notes internes</label><textarea id="notes" name="notes" rows={2} value={values.notes ?? ""} onChange={set("notes")} className="field" /></div>
        {(!showScan || scanBlocked) && (
          <div>
            <label className="label" htmlFor="file">{scanBlocked ? "Joindre le scan (facultatif)" : "Ajouter un scan"}</label>
            <input id="file" type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="text-[14px]" />
          </div>
        )}
      </section>

      {state.error && <p role="alert" className="rounded-lg border border-crit/25 bg-crit/10 px-3 py-2 text-[14px] text-crit-ink">{state.error}</p>}
      <div className="sticky bottom-[72px] z-20 flex justify-end lg:bottom-4">
        <button className="btn-primary shadow-lg" disabled={pending || scan.busy}>{pending ? "Enregistrement…" : submitLabel}</button>
      </div>
    </form>
  );
}

export const CONVENTION_FIELDS = FIELDS;
