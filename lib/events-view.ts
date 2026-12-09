/** Mise en forme de la liste des événements (fonctions pures, sans base). */
import type { EventFilters } from "@/lib/data";

/** Paramètres d'URL de la liste (et de son export) — tous facultatifs. */
export type EventListParams = {
  q?: string;
  communaute?: string;
  type?: string;
  statut?: string;
  du?: string;
  au?: string;
  a_faire?: string;
  page?: string;
};

const TYPES = new Set(["atelier", "meetup", "formation", "hackathon", "conference", "autre"]);
const STATUSES = new Set(["planifie", "realise", "annule"]);

function isoDay(v: string | undefined, endOfDay: boolean): Date | undefined {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? undefined : d;
}

/**
 * Traduit les paramètres d'URL en filtres de requête.
 * Le périmètre vient toujours du rôle : un responsable reste dans sa communauté, quoi que dise l'URL.
 */
export function filtersFromParams(sp: EventListParams, scope: { role: string; communityId: string | null }, now = new Date()): EventFilters {
  return {
    communityId: scope.role === "admin" ? sp.communaute || undefined : (scope.communityId ?? "∅"),
    type: sp.type && TYPES.has(sp.type) ? sp.type : undefined,
    status: sp.statut && STATUSES.has(sp.statut) ? sp.statut : undefined,
    q: sp.q?.trim().slice(0, 100) || undefined,
    from: isoDay(sp.du, false),
    to: isoDay(sp.au, true),
    missingReport: sp.a_faire === "compte-rendu" || undefined,
    toClose: sp.a_faire === "cloturer" || undefined,
    now,
  };
}

const MONTH = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Regroupe des lignes par mois (UTC = heure de Lomé), dans l'ordre où elles arrivent. */
export function groupByMonth<T extends { startsAt: Date | string }>(rows: T[]): { month: string; label: string; rows: T[] }[] {
  const out: { month: string; label: string; rows: T[] }[] = [];
  for (const r of rows) {
    const d = new Date(r.startsAt);
    const month = d.toISOString().slice(0, 7);
    const last = out[out.length - 1];
    if (last && last.month === month) last.rows.push(r);
    else out.push({ month, label: MONTH.format(d), rows: [r] });
  }
  return out;
}

export type EventTab = "avant" | "jour-j" | "apres";

/** Onglet par défaut de la fiche : « Après » pour un événement passé, sinon « Avant ». */
export function defaultTab(startsAt: Date | string, now = new Date()): EventTab {
  return new Date(startsAt).getTime() < now.getTime() ? "apres" : "avant";
}

export function parseTab(v: string | undefined, startsAt: Date | string, now = new Date()): EventTab {
  return v === "avant" || v === "jour-j" || v === "apres" ? v : defaultTab(startsAt, now);
}
