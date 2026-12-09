"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center px-6 text-center">
      <div>
        <h1 className="text-[24px] font-bold">Une erreur est survenue</h1>
        <p className="mt-1 text-ink-2">Vérifiez votre connexion puis réessayez.</p>
        <button onClick={reset} className="btn-primary mt-4">Réessayer</button>
      </div>
    </div>
  );
}
