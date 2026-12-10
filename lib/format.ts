/** Formatage en français, fuseau de Lomé (GMT). */
const TZ = "Africa/Lome";

export const fmtDate = (d: Date | string | null | undefined) =>
  d
    ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(
        typeof d === "string" ? new Date(d) : d,
      )
    : "—";

/** « Mercredi 18 novembre 2026 » (majuscule au seul premier mot). */
export const fmtDateLong = (d: Date | string) => {
  const s = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(
    typeof d === "string" ? new Date(d) : d,
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const fmtDateShort = (d: Date | string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", timeZone: TZ }).format(
    typeof d === "string" ? new Date(d) : d,
  );

export const fmtDateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(typeof d === "string" ? new Date(d) : d);

export const fmtTime = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(d);

export const fmtMonth = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: TZ }).format(d);

/** « aujourd'hui, 22:06 », « hier, 09:12 », « 6 déc. », « 3 nov. 2025 » (jours de Lomé). */
export function fmtRelativeDay(d: Date, now = new Date()): string {
  const day = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(x); // AAAA-MM-JJ
  const today = day(now);
  const yesterday = day(new Date(now.getTime() - 86400000));
  if (day(d) === today) return `aujourd'hui, ${fmtTime(d)}`;
  if (day(d) === yesterday) return `hier, ${fmtTime(d)}`;
  const sameYear = day(d).slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: TZ }).format(d);
}

export const fmtNum = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

export const fmtFcfa = (n: number | null | undefined) =>
  n == null ? "—" : `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;

export const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

export const EVENT_TYPES: Record<string, string> = {
  atelier: "Atelier",
  meetup: "Meetup",
  formation: "Formation",
  hackathon: "Hackathon",
  conference: "Conférence",
  autre: "Autre",
};

export const EVENT_STATUS: Record<string, string> = {
  planifie: "Planifié",
  realise: "Réalisé",
  annule: "Annulé",
};

export const COMMUNITY_STATUS: Record<string, string> = {
  active: "Active",
  en_veille: "En veille",
  archivee: "Archivée",
};

export const RENEWAL: Record<string, string> = {
  aucun: "Sans renouvellement",
  tacite: "Tacite reconduction",
  expresse: "Renouvellement exprès",
};

/** Date du jour au format AAAA-MM-JJ (Lomé = UTC). */
export const todayISO = () => new Date().toISOString().slice(0, 10);

export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
