/**
 * Règles de comptage de l'impact — une seule source de vérité pour l'accueil public,
 * « Aujourd'hui », le bilan et Notion.
 *
 * Pour chaque événement, on retient le plus grand des deux totaux : mesuré (présences QR) ou déclaré.
 * Le mesuré est un plancher : des participants peuvent ne pas avoir scanné.
 */

export type CheckinAgg = { total: number; youth: number; women: number };
export type CountSource = "mesure" | "declare";
export type Retained = { total: number; youth: number; women: number; measured: number; source: CountSource };

type Declared = { participantsTotal: number; participantsYouth: number; participantsWomen: number };

export function retainedCounts(d: Declared, c?: CheckinAgg): Retained {
  const measured = c?.total ?? 0;
  if (c && measured > 0 && measured >= d.participantsTotal) {
    return { total: c.total, youth: c.youth, women: c.women, measured, source: "mesure" };
  }
  return { total: d.participantsTotal, youth: d.participantsYouth, women: d.participantsWomen, measured, source: "declare" };
}

/** Heures de formation dispensées = participants × durée (arrondi à la demi-heure). */
export function trainingHours(total: number, startsAt: Date, endsAt: Date | null): number {
  if (!endsAt) return 0;
  const hours = (endsAt.getTime() - startsAt.getTime()) / 3_600_000;
  if (!(hours > 0)) return 0;
  return Math.round(total * hours * 2) / 2;
}

/** Période de même durée qui se termine juste avant `from`. */
export function previousPeriod(from: Date, to: Date): { from: Date; to: Date } {
  const span = to.getTime() - from.getTime();
  const prevTo = new Date(from.getTime() - 1);
  return { from: new Date(prevTo.getTime() - span), to: prevTo };
}

export function delta(cur: number, prev: number): { diff: number; pct: number | null } {
  return { diff: cur - prev, pct: prev === 0 ? null : Math.round(((cur - prev) / prev) * 100) };
}
