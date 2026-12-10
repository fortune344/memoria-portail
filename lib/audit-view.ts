/** Lecture du journal d'audit : phrases lisibles, rafales d'échecs, encadré « À surveiller ». Fonctions pures. */
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS } from "@/lib/login-limits";

export const ACTION_LABELS: Record<string, string> = {
  "auth.login": "Connexion",
  "auth.logout": "Déconnexion",
  "auth.failed": "Échec de connexion",
  "auth.password_changed": "Mot de passe changé",
  "auth.password_failed": "Échec du changement de mot de passe",
  "access.denied": "Accès refusé",
  "ai.ask": "Question à l'assistant",
  "ai.bilan": "Bilan rédigé avec l'IA",
  "ai.convention_scan": "Convention lue par l'IA",
  "ai.report": "Compte rendu rédigé avec l'IA",
  "community.create": "Communauté créée",
  "community.update": "Communauté modifiée",
  "convention.agenda": "Échéances exportées vers un agenda",
  "convention.create": "Convention créée",
  "convention.delete": "Convention supprimée",
  "convention.file_download": "Document de convention téléchargé",
  "convention.file_upload": "Document de convention déposé",
  "convention.update": "Convention modifiée",
  "convention.view": "Convention consultée",
  "demo.reset": "Démonstration remise à zéro",
  "event.counts": "Participation saisie",
  "event.create": "Événement créé",
  "event.delete": "Événement supprimé",
  "event.report": "Compte rendu modifié",
  "event.update": "Événement modifié",
  "export.events": "Export des événements",
  "export.notion": "Envoi vers Notion",
  "notion.prepare": "Espace Notion préparé",
  "notion.sync": "Synchronisation avec Notion",
  "referent.create": "Référent ajouté",
  "referent.delete": "Référent effacé",
  "referent.renew": "Consentement renouvelé",
  "settings.ai_conventions": "Réglage de l'IA pour les conventions",
  "user.create": "Compte créé",
  "user.disable": "Compte désactivé",
  "user.enable": "Compte réactivé",
  "user.reset_password": "Mot de passe réinitialisé",
};

export const actionLabel = (action: string) => ACTION_LABELS[action] ?? action;

/** « Afi Mensah — Compte rendu modifié : … » ; sans acteur : « Système ». */
export function auditSentence(r: { actorName: string | null; action: string; summary: string }): string {
  const who = r.actorName?.trim() || "Système";
  const what = actionLabel(r.action);
  const detail = r.summary.trim();
  if (!detail) return `${who} · ${what}`;
  if (detail.toLowerCase().startsWith(what.toLowerCase())) return r.actorName && detail.includes(who) ? detail : `${who} · ${detail}`;
  return `${who} · ${what} : ${detail}`;
}

const DAY = 86_400_000;
const BURST_WINDOW_MS = 15 * 60_000;
const BURST_MIN = 5;

/** Plus grande grappe d'instants (triés) tenant dans `span` ms. */
function densest(times: Date[], span: number) {
  let best = { count: 0, first: times[0], last: times[0] };
  let j = 0;
  for (let i = 0; i < times.length; i++) {
    if (j < i) j = i;
    while (j + 1 < times.length && times[j + 1].getTime() - times[i].getTime() <= span) j++;
    const count = j - i + 1;
    // À égalité, la grappe la plus récente.
    if (count >= best.count) best = { count, first: times[i], last: times[j] };
  }
  return best;
}

/**
 * Rafales d'échecs de connexion : au moins 5 échecs (auth.failed) pour un même e-mail dans une fenêtre
 * glissante de 15 min, sur les 7 derniers jours. `throttled` : la limite de connexion s'est déclenchée.
 */
export function failedBursts(
  rows: { entityId: string | null; createdAt: Date }[],
  now: Date,
): { email: string; count: number; first: Date; last: Date; throttled: boolean }[] {
  const since = now.getTime() - 7 * DAY;
  const byEmail = new Map<string, Date[]>();
  for (const r of rows) {
    if (!r.entityId || r.createdAt.getTime() < since) continue;
    byEmail.set(r.entityId, [...(byEmail.get(r.entityId) ?? []), r.createdAt]);
  }
  const out: { email: string; count: number; first: Date; last: Date; throttled: boolean }[] = [];
  for (const [email, list] of byEmail) {
    const times = [...list].sort((a, b) => a.getTime() - b.getTime());
    const best = densest(times, BURST_WINDOW_MS);
    if (best.count < BURST_MIN) continue;
    const throttled = densest(times, LOGIN_WINDOW_MS).count >= LOGIN_MAX_FAILURES;
    out.push({ email, count: best.count, first: best.first, last: best.last, throttled });
  }
  return out.sort((a, b) => b.last.getTime() - a.last.getTime());
}

export type WatchRow = {
  action: string;
  actorEmail: string | null;
  actorName: string | null;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  at: Date;
};

export type WatchItem = {
  kind: "denied" | "burst" | "exports" | "downloads" | "agendas";
  count: number;
  title: string;
  detail: string;
  tone: "crit" | "warn" | "neutral";
  href: string;
};

const TZ = "Africa/Lome";
const dayTime = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(d);
const time = (d: Date) => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(d);
const sameDay = (a: Date, b: Date) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: TZ }).format(a) ===
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: TZ }).format(b);
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
const q = (o: Record<string, string>) => `/espace/journal?${new URLSearchParams(o).toString()}`;

/** « x (×2), y » : chaque valeur avec son nombre d'occurrences, les plus fréquentes d'abord. */
function tally(values: string[]): string {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([v, n]) => (n > 1 ? `${v} (×${n})` : v))
    .join(", ");
}

/**
 * Encadré « À surveiller » : ce qui mérite un regard sur les 7 derniers jours.
 * `names` : nom lisible d'une communauté ou d'un événement visé, par identifiant (à défaut, l'identifiant).
 */
export function watchItems(rows: WatchRow[], now: Date, names: Record<string, string> = {}): WatchItem[] {
  const named = (id: string) => (names[id] ? `« ${names[id]} »` : id);
  const recent = rows.filter((r) => r.at.getTime() >= now.getTime() - 7 * DAY);
  const items: WatchItem[] = [];

  const denied = new Map<string, WatchRow[]>();
  for (const r of recent.filter((r) => r.action === "access.denied")) {
    const k = r.actorEmail ?? "compte inconnu";
    denied.set(k, [...(denied.get(k) ?? []), r]);
  }
  for (const [email, list] of [...denied.entries()].sort((a, b) => b[1].length - a[1].length)) {
    const targets = list.map((r) =>
      r.entityType === "page" && r.entityId
        ? r.entityId
        : r.entityType === "community" && r.entityId
          ? `communauté ${named(r.entityId)}`
          : r.entityType === "event" && r.entityId
            ? `événement ${named(r.entityId)}`
            : "route réservée",
    );
    items.push({
      kind: "denied",
      count: list.length,
      title: `${plural(list.length, "accès refusé", "accès refusés")} · ${email}`,
      detail: `${tally(targets)} · journalisés, page « introuvable » servie`,
      tone: "crit",
      href: q({ personne: email, famille: "access." }),
    });
  }

  const bursts = failedBursts(
    recent.filter((r) => r.action === "auth.failed").map((r) => ({ entityId: r.entityId, createdAt: r.at })),
    now,
  );
  for (const b of bursts) {
    items.push({
      kind: "burst",
      count: b.count,
      title: `${b.count} échecs de connexion · ${b.email}`,
      detail: `${dayTime(b.first)} → ${sameDay(b.first, b.last) ? time(b.last) : dayTime(b.last)}${b.throttled ? " · limitation déclenchée" : ""}`,
      tone: "warn",
      href: q({ personne: b.email, famille: "auth." }),
    });
  }

  const who = (list: WatchRow[]) => tally(list.map((r) => r.actorName ?? r.actorEmail ?? "Système"));
  const groups: [WatchItem["kind"], (r: WatchRow) => boolean, string, string, string][] = [
    ["exports", (r) => r.action.startsWith("export."), "export de données", "exports de données", "export."],
    ["downloads", (r) => r.action === "convention.file_download", "document de convention téléchargé", "documents de convention téléchargés", "convention."],
    ["agendas", (r) => r.action === "convention.agenda", "agenda d'échéances exporté", "agendas d'échéances exportés", "convention."],
  ];
  for (const [kind, match, one, many, famille] of groups) {
    const list = recent.filter(match);
    if (list.length === 0) continue;
    items.push({ kind, count: list.length, title: plural(list.length, one, many), detail: `par ${who(list)}`, tone: "neutral", href: q({ famille }) });
  }
  return items;
}
