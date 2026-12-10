"use client";
import Link from "next/link";

/** Erreur dans une page de l'espace : la navigation reste disponible, la page peut être rechargée. */
export default function EspaceError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <h1 className="display text-[24px]">Cette page n&apos;a pas pu s&apos;afficher</h1>
      <p className="mt-2 text-[15px] text-ink-2">
        Vos données ne sont pas touchées. Réessayez ; si l&apos;erreur revient, transmettez la référence ci-dessous à l&apos;administrateur.
      </p>
      {error.digest && <p className="mt-3 text-[13px] text-ink-3">Référence : {error.digest}</p>}
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">Réessayer</button>
        <Link href="/espace" className="btn-ghost">Retour à Aujourd&apos;hui</Link>
      </div>
    </div>
  );
}
