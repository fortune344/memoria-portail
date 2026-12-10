import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  kicker,
  description,
  actions,
}: {
  title: string;
  kicker?: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kicker && <p className="kicker mb-1.5">{kicker}</p>}
        <h1 className="serif text-[30px] leading-[1.05] sm:text-[36px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function CardTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-5 pt-4 pb-3">
      <h2 className="serif text-[19px] leading-tight">{children}</h2>
      {aside && <div className="text-[13px] text-ink-2">{aside}</div>}
    </div>
  );
}

export type Tone = "neutral" | "good" | "warn" | "crit" | "info" | "dark";
const TONES: Record<Tone, string> = {
  neutral: "bg-plane text-ink-2 border-line",
  good: "bg-good-soft text-good border-[#bfe3ca]",
  warn: "bg-warn-soft text-warn border-[#f1d48a]",
  crit: "bg-crit-soft text-crit border-[#efb8b3]",
  info: "bg-accent-soft text-accent border-[#c2cfee]",
  dark: "bg-ink text-white border-ink",
};
const MARKS: Partial<Record<Tone, string>> = { good: "●", warn: "▲", crit: "■", info: "◆" };

/** Pastille d'état : la couleur n'est jamais seule (symbole + texte). */
export function Badge({ children, tone = "neutral", wrap = false }: { children: ReactNode; tone?: Tone; wrap?: boolean }) {
  // wrap : texte long (source d'un consentement, état d'une convention dans une tuile étroite) qui peut passer à la ligne.
  const shape = wrap ? "items-start rounded-2xl" : "items-center whitespace-nowrap rounded-full";
  return (
    <span className={`inline-flex gap-1.5 border px-2.5 py-0.5 text-[12px] font-semibold ${shape} ${TONES[tone]}`}>
      {MARKS[tone] && <span aria-hidden className={`text-[8px] ${wrap ? "leading-[18px]" : ""}`}>{MARKS[tone]}</span>}
      <span>{children}</span>
    </span>
  );
}

/** Origine d'un chiffre : mesuré par QR ou déclaré. */
export function SourceBadge({ source, measured }: { source: "mesure" | "declare"; measured?: number }) {
  if (source === "mesure") return <Badge tone="good">mesuré</Badge>;
  return <Badge>{measured ? `déclaré · ${measured} mesurés` : "déclaré"}</Badge>;
}

export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: color }} />;
}

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  return (
    <div className="card px-4 py-3.5">
      <p className="text-[13px] text-ink-2">{label}</p>
      <p className="serif mt-1 text-[32px] leading-none">{value}</p>
      {hint && <p className="mt-1.5 text-[12px] text-ink-3">{hint}</p>}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[12px] border border-dashed border-line-2 px-6 py-10 text-center">
      <p className="serif text-[20px]">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[14px] text-ink-2">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Bandeau des données fictives : seulement quand la démonstration est active (pas sur une vraie instance). */
export function DemoBanner() {
  if (process.env.SEED_DEMO === "false") return null;
  return (
    <p className="border-b border-[#f1d48a] bg-warn-soft px-4 py-1.5 text-center text-[12px] text-warn">
      Démonstration : toutes les communautés, personnes et conventions affichées sont fictives.
    </p>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-3 inline-flex min-h-[32px] items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
      <span aria-hidden>←</span> {children}
    </Link>
  );
}

/** Fil coloré d'une communauté (rappel du logo). */
export function Thread({ color, className = "" }: { color: string; className?: string }) {
  return <span aria-hidden className={`block w-[4px] self-stretch rounded-full ${className}`} style={{ background: color }} />;
}
