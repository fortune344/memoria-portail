"use client";
import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center px-6 text-center">
      <div>
        <h1 className="display text-[26px]">Cette page n&apos;a pas pu s&apos;afficher</h1>
        <p className="mt-2 text-ink-2">Vérifiez votre connexion, puis réessayez.</p>
        <div className="mt-5 flex justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">Réessayer</button>
          <Link href="/" className="btn-ghost">Accueil</Link>
        </div>
      </div>
    </div>
  );
}
