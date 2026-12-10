import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Indicateur clé : une valeur, et sa comparaison avec la période précédente.
 * La comparaison est toujours écrite en toutes lettres (jamais la couleur seule).
 */
export function Kpi({
  label,
  value,
  delta,
  href,
  note,
  big = false,
  points,
  spark,
}: {
  label: string;
  value: string;
  delta?: { diff: number; pct: number | null };
  href?: string;
  note?: ReactNode;
  big?: boolean;
  /** Écart en points de pourcentage (pour une part), à la place de `delta`. */
  points?: number;
  spark?: number[];
}) {
  const body = (
    <>
      <p className="text-[13px] font-semibold text-ink-2">{label}</p>
      <p className={`display tnum my-1.5 leading-none ${big ? "text-[56px]" : "text-[34px]"}`}>{value}</p>
      {delta && <DeltaLine delta={delta} />}
      {points !== undefined && <DeltaLine delta={{ diff: points, pct: null }} unit=" pt" />}
      {note && <p className="mt-1 text-[12px] text-ink-3">{note}</p>}
      {spark && spark.length > 1 && <Sparkline values={spark} />}
    </>
  );
  const cls = "card block h-full px-4 py-3.5";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-line-2 hover:bg-white`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function DeltaLine({ delta, unit = "" }: { delta: { diff: number; pct: number | null }; unit?: string }) {
  const up = delta.diff > 0;
  const flat = delta.diff === 0;
  const sign = up ? "+" : flat ? "" : "−";
  const abs = Math.abs(delta.diff);
  const plural = unit && abs > 1 ? "s" : "";
  const text = delta.pct === null ? `${sign}${abs.toLocaleString("fr-FR")}${unit}${plural}` : `${sign}${Math.abs(delta.pct)} %`;
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-[12px] text-ink-2">
      <b className={`whitespace-nowrap font-semibold ${flat ? "text-ink-2" : up ? "text-good" : "text-crit"}`}>
        <span aria-hidden>{flat ? "＝" : up ? "▲" : "▼"}</span> {flat ? "stable" : text}
      </b>
      <span>vs période précédente</span>
    </p>
  );
}

/** Petite courbe de tendance (décorative : la valeur et l'écart sont écrits à côté). */
export function Sparkline({ values }: { values: number[] }) {
  const w = 240;
  const h = 30;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-2 h-[30px] w-full" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className="text-ink" />
    </svg>
  );
}
