"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/lib/actions/communities";

export function ReferentForm({ action }: { action: (s: FormState, f: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      setOpen(false);
    }
  }, [state]);
  if (!open)
    return (
      <div className="px-5 pb-5">
        {state.ok && <p className="mb-2 text-[13px] text-good-ink">✓ {state.ok}</p>}
        <button className="btn-ghost btn-sm" onClick={() => setOpen(true)}>+ Ajouter un référent</button>
      </div>
    );
  return (
    <form ref={ref} action={formAction} className="space-y-3 border-t border-line bg-plane/60 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Nom complet *</label><input name="fullName" required className="field" /></div>
        <div><label className="label">Fonction *</label><input name="fonction" required placeholder="Président·e, coordinateur…" className="field" /></div>
        <div><label className="label">E-mail</label><input name="email" type="email" className="field" /></div>
        <div><label className="label">Téléphone</label><input name="phone" type="tel" placeholder="+228 …" className="field" /></div>
      </div>
      <p className="text-[12px] text-ink-3">Ne collectez que ce qui est utile pour joindre la communauté (minimisation).</p>
      <div className="rounded-lg border border-line-2 bg-white p-3">
        <label className="flex items-start gap-3 text-[14px]">
          <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-ink" />
          <span>
            <span className="font-medium">Consentement explicite recueilli *</span>
            <span className="block text-[13px] text-ink-2">
              La personne a accepté que ses coordonnées soient conservées par l&apos;Institut français du Togo, pour la seule gestion du partenariat,
              pendant 2 ans (loi n° 2019-014 relative à la protection des données à caractère personnel).
            </span>
          </span>
        </label>
        <input name="consentSource" required placeholder="Comment ? ex. formulaire signé le 12/12, e-mail du…" className="field mt-3" />
      </div>
      <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="isPrimary" className="h-4 w-4 accent-ink" /> Référent principal</label>
      {state.error && <p role="alert" className="rounded-lg border border-crit/25 bg-crit/10 px-3 py-2 text-[14px] text-crit-ink">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary btn-sm" disabled={pending}>{pending ? "…" : "Enregistrer"}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  );
}
