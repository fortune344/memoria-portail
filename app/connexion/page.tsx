import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/authz";
import { loginReason, safeNext } from "@/lib/redirects";
import { demoLoginCards } from "@/lib/demo";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Connexion" };
export const dynamic = "force-dynamic";

/** Fils du panneau : chaque trait finit par un point, comme un événement sur une ligne de temps. */
const LINES = [
  { h: 44, c: "#257de0" },
  { h: 78, c: "#f47230" },
  { h: 61, c: "#00b894" },
  { h: 93, c: "#f2a600" },
  { h: 33, c: "#ee7fac" },
  { h: 71, c: "#008a17" },
  { h: 55, c: "#6a4ce2" },
  { h: 100, c: "#ec4647" },
  { h: 50, c: "#257de0" },
  { h: 82, c: "#00b894" },
];

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ raison?: string; suite?: string }>;
}) {
  const { raison, suite } = await searchParams;
  if (await getCurrentUser()) redirect(safeNext(suite));
  const reason = loginReason(raison);
  const next = safeNext(suite);
  const cards = demoLoginCards();

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="mx-auto w-full max-w-[380px] py-6 lg:my-auto">
          <Link href="/" aria-label="Mémoria, accueil public">
            <Logo sub={false} />
          </Link>
          <h1 className="display mt-3 text-[38px] leading-[1.1]">Espace de gestion</h1>
          <p className="mt-2 mb-6 text-[14.5px] leading-relaxed text-ink-2">
            Réservé à l&apos;équipe de l&apos;Institut et aux responsables des communautés partenaires.
          </p>
          {reason && (
            <p
              role="status"
              className={`mb-5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${
                raison === "expiree" ? "border-warn/30 bg-warn-soft text-warn-ink" : "border-line-2 bg-surface text-ink-2"
              }`}
            >
              {reason}
            </p>
          )}
          <LoginForm suite={next === "/espace" ? "" : next} cards={cards} />
          <p className="mt-6 flex gap-4 text-[12.5px] text-ink-3">
            <Link href="/confidentialite" className="underline underline-offset-2">Données personnelles</Link>
            <Link href="/" className="underline underline-offset-2">Portail public</Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-ink lg:block" aria-hidden="true">
        <div className="absolute inset-x-[6%] top-[8%] bottom-[44%]">
          {LINES.map((l, i) => (
            <span
              key={i}
              className="absolute bottom-0 w-[3px] -translate-x-1/2 rounded-full"
              style={{ left: `${(i + 0.5) * (100 / LINES.length)}%`, height: `${l.h}%`, background: l.c }}
            >
              <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full" style={{ background: l.c }} />
            </span>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="display max-w-md text-[36px] leading-[1.05]">Chaque atelier, chaque convention, chaque jeune compté.</p>
          <p className="mt-4 max-w-md text-[14px] text-white/60">
            La mémoire des communautés tech de Lomé, réunie par l&apos;Institut français du Togo.
          </p>
        </div>
      </div>
    </div>
  );
}
