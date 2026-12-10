"use client";
import { useActionState } from "react";
import type { FormState } from "@/lib/actions/communities";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** Bouton d'une action Notion (préparer, synchroniser) avec son résultat, annoncé aux lecteurs d'écran. */
export function NotionActionButton({
  action,
  label,
  pendingLabel,
  primary = false,
}: {
  action: Action;
  label: string;
  pendingLabel: string;
  primary?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col items-start gap-2">
      <button className={primary ? "btn-primary btn-sm" : "btn-ghost btn-sm"} disabled={pending}>
        {pending ? pendingLabel : label}
      </button>
      <p role="status" className={`text-[13px] ${state.error ? "text-crit" : "text-ink-2"}`}>
        {state.error ?? state.ok ?? ""}
      </p>
    </form>
  );
}

/** Entrée « Envoyer vers Notion » du menu Exporter de la liste des événements. */
export function NotionMenuItem({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="border-t border-line pt-1.5 mt-1.5">
      <button disabled={pending} className="block w-full rounded-lg px-3 py-2.5 text-left text-[14px] hover:bg-plane disabled:opacity-60">
        <b className="font-semibold">{pending ? "Envoi vers Notion…" : "Envoyer vers Notion"}</b>
        <span className="block text-[12px] text-ink-3">Met à jour l&apos;archive : communautés et événements documentés</span>
      </button>
      {(state.error || state.ok) && (
        <p role="status" className={`px-3 pb-2 text-[12.5px] ${state.error ? "text-crit" : "text-good"}`}>
          {state.error ?? state.ok}
        </p>
      )}
    </form>
  );
}
