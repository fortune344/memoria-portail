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
        {kicker && <p className="mb-1 text-[12px] font-semibold uppercase tracking-[.12em] text-ink-3">{kicker}</p>}
        <h1 className="text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-ink-2">{description}</p>}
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
      <h2 className="text-[15px] font-semibold tracking-tight">{children}</h2>
      {aside && <div className="text-[13px] text-ink-2">{aside}</div>}
    </div>
  );
}

type Tone = "neutral" | "good" | "warn" | "crit" | "info" | "dark";
const TONES: Record<Tone, string> = {
  neutral: "bg-plane text-ink-2 border-line",
  good: "bg-good/10 text-good-ink border-good/25",
  warn: "bg-warn/15 text-warn-ink border-warn/40",
  crit: "bg-crit/10 text-crit-ink border-crit/25",
  info: "bg-focus/10 text-[#1757ac] border-focus/25",
  dark: "bg-ink text-white border-ink",
};
const ICONS: Partial<Record<Tone, string>> = { good: "●", warn: "▲", crit: "■" };

/** Pastille d'état : la couleur n'est jamais seule (icône + texte). */
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[12px] font-medium ${TONES[tone]}`}>
      {ICONS[tone] && <span aria-hidden className="text-[8px]">{ICONS[tone]}</span>}
      {children}
    </span>
  );
}

export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: color }} />;
}

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  return (
    <div className="card px-4 py-3.5">
      <p className="text-[13px] text-ink-2">{label}</p>
      <p className="mt-1 text-[26px] font-semibold leading-none tracking-tight">{value}</p>
      {hint && <p className="mt-1.5 text-[12px] text-ink-3">{hint}</p>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line-2 px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-[14px] text-ink-2">{children}</div>}
    </div>
  );
}

export function DemoBanner() {
  return (
    <p className="border-b border-warn/40 bg-warn/15 px-4 py-1.5 text-center text-[12px] text-warn-ink">
      Démonstration : toutes les communautés, personnes et conventions affichées sont fictives.
    </p>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-3 inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
      <span aria-hidden>←</span> {children}
    </Link>
  );
}
