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
}: {
  label: string;
  value: string;
  delta?: { diff: number; pct: number | null };
  href?: string;
  note?: ReactNode;
  big?: boolean;
}) {
  const body = (
    <>
      <p className="text-[13px] font-semibold text-ink-2">{label}</p>
      <p className={`serif tnum my-1.5 leading-none ${big ? "text-[56px]" : "text-[34px]"}`}>{value}</p>
      {delta && <DeltaLine delta={delta} />}
      {note && <p className="mt-1 text-[12px] text-ink-3">{note}</p>}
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

export function DeltaLine({ delta }: { delta: { diff: number; pct: number | null } }) {
  const up = delta.diff > 0;
  const flat = delta.diff === 0;
  const sign = up ? "+" : flat ? "" : "−";
  const abs = Math.abs(delta.diff);
  const text = delta.pct === null ? `${sign}${abs.toLocaleString("fr-FR")}` : `${sign}${Math.abs(delta.pct)} %`;
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-[12px] text-ink-2">
      <b className={`whitespace-nowrap font-semibold ${flat ? "text-ink-2" : up ? "text-good" : "text-crit"}`}>
        <span aria-hidden>{flat ? "＝" : up ? "▲" : "▼"}</span> {flat ? "stable" : text}
      </b>
      <span>vs période précédente</span>
    </p>
  );
}
