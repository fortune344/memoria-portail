"use client";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import type { FormState } from "@/lib/actions/communities";

export function ReferentForm({ action }: { action: (s: FormState, f: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  const id = useId();
  // Après une action, React 19 remet le formulaire à ses valeurs par défaut : on y replace la saisie renvoyée en cas d'erreur.
  const f = state.error ? (state.fields ?? {}) : {};
  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      setOpen(false);
    }
  }, [state]);
  if (!open)
    return (
      <div className="px-5 pb-4">
        {state.ok && <p role="status" className="mb-2 text-[13px] text-good-ink">✓ {state.ok}</p>}
        <button className="btn-ghost btn-sm" onClick={() => setOpen(true)}>+ Ajouter un référent</button>
      </div>
    );
  return (
    <form ref={ref} action={formAction} className="space-y-3 border-t border-line bg-plane/60 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor={`${id}-name`}>Nom complet *</label><input id={`${id}-name`} name="fullName" required defaultValue={f.fullName} className="field" /></div>
        <div><label className="label" htmlFor={`${id}-fonction`}>Fonction *</label><input id={`${id}-fonction`} name="fonction" required defaultValue={f.fonction} placeholder="Président·e, coordinateur…" className="field" /></div>
        <div><label className="label" htmlFor={`${id}-email`}>E-mail</label><input id={`${id}-email`} name="email" type="email" defaultValue={f.email} className="field" /></div>
        <div><label className="label" htmlFor={`${id}-phone`}>Téléphone</label><input id={`${id}-phone`} name="phone" type="tel" defaultValue={f.phone} placeholder="+228 …" className="field" /></div>
      </div>
      <p className="text-[12px] text-ink-3">Ne collectez que ce qui est utile pour joindre la communauté (minimisation).</p>
      <div className="rounded-lg border border-line-2 bg-surface p-3">
        <label className="flex items-start gap-3 text-[14px]">
          <input type="checkbox" name="consent" defaultChecked={f.consent === "on"} className="mt-1 h-4 w-4 accent-ink" />
          <span>
            <span className="font-medium">Consentement explicite recueilli *</span>
            <span className="block text-[13px] text-ink-2">
              La personne a accepté que ses coordonnées soient conservées par l&apos;Institut français du Togo, pour la seule gestion du partenariat,
              pendant 2 ans (loi n° 2019-014 relative à la protection des données à caractère personnel).
            </span>
          </span>
        </label>
        <label className="sr-only" htmlFor={`${id}-source`}>Source du consentement</label>
        <input id={`${id}-source`} name="consentSource" required defaultValue={f.consentSource} placeholder="Comment ? ex. formulaire signé le 12/12, e-mail du…" className="field mt-3" />
      </div>
      <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="isPrimary" defaultChecked={f.isPrimary === "on"} className="h-4 w-4 accent-ink" /> Référent principal</label>
      {state.error && <p role="alert" className="rounded-lg border border-crit/25 bg-crit/10 px-3 py-2 text-[14px] text-crit-ink">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary btn-sm" disabled={pending}>{pending ? "…" : "Enregistrer"}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  );
}

/** « Prolonger après nouveau consentement » : nouvelle date, nouvelle source, conservation repoussée de 2 ans. */
export function RenewConsentForm({
  referentId,
  action,
}: {
  referentId: string;
  action: (s: FormState, f: FormData) => Promise<FormState>;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [source, setSource] = useState("");
  const id = useId();
  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state]);
  if (!open)
    return (
      <div className="mt-2">
        {state.ok && <p role="status" className="mb-1 text-[12.5px] text-good-ink">✓ {state.ok}</p>}
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(true)}>
          Prolonger après nouveau consentement
        </button>
      </div>
    );
  return (
    <form action={formAction} className="mt-2 space-y-2 rounded-lg border border-line-2 bg-plane/60 p-3">
      <input type="hidden" name="id" value={referentId} />
      <label className="flex items-start gap-2 text-[13px]">
        <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-ink" />
        <span>La personne a renouvelé son accord pour 2 ans de conservation.</span>
      </label>
      <label className="label" htmlFor={`${id}-source`}>Comment ?</label>
      <input
        id={`${id}-source`}
        name="consentSource"
        required
        value={source}
        onChange={(e) => setSource(e.target.value)}
        placeholder="ex. e-mail du 10/12, formulaire signé"
        className="field"
      />
      {state.error && <p role="alert" className="text-[13px] text-crit-ink">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary btn-sm" disabled={pending}>{pending ? "…" : "Prolonger"}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  );
}
