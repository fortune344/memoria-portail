/**
 * « Aujourd'hui » : ce qui demande une action, classé par urgence.
 * Règles pures (testées) ; la collecte des données est dans lib/todo-data.ts.
 */

export type TodoKind = "convention_expiree" | "preavis" | "a_cloturer" | "cr_manquant" | "conservation" | "notion_echec";
export type TodoItem = { kind: TodoKind; urgency: number; title: string; reason: string; since: string; href: string; cta: string };

export const URGENCY: Record<TodoKind, number> = {
  convention_expiree: 100,
  preavis: 90,
  a_cloturer: 70,
  cr_manquant: 60,
  notion_echec: 50,
  conservation: 40,
};

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const frDate = (s: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${s}T00:00:00Z`));

type Ev = { id: string; title: string; status: string; startsAt: Date; report: string | null; notionError: string | null };

export function eventTodos(evts: Ev[], now: Date): TodoItem[] {
  const out: TodoItem[] = [];
  for (const e of evts) {
    const start = new Date(e.startsAt);
    if (e.status === "planifie" && start.getTime() < now.getTime() - 12 * 3600_000) {
      out.push({
        kind: "a_cloturer",
        urgency: URGENCY.a_cloturer,
        title: e.title,
        reason: `A eu lieu le ${frDate(iso(start))} mais est toujours « planifié » : indiquez s'il a été réalisé et sa participation.`,
        since: iso(start),
        href: `/espace/evenements/${e.id}?onglet=jour-j`,
        cta: "Clôturer",
      });
    }
    if (e.status === "realise" && !e.report?.trim() && start.getTime() < now.getTime() - 3 * DAY) {
      out.push({
        kind: "cr_manquant",
        urgency: URGENCY.cr_manquant,
        title: e.title,
        reason: `Réalisé le ${frDate(iso(start))}, sans compte rendu.`,
        since: iso(start),
        href: `/espace/evenements/${e.id}?onglet=apres`,
        cta: "Rédiger",
      });
    }
    if (e.notionError) {
      out.push({
        kind: "notion_echec",
        urgency: URGENCY.notion_echec,
        title: e.title,
        reason: `Archivage Notion en échec : ${e.notionError}`,
        since: iso(start),
        href: `/espace/evenements/${e.id}?onglet=apres`,
        cta: "Réessayer",
      });
    }
  }
  return out;
}

type Conv = { id: string; reference: string; communityName: string; state: string; daysLeft: number; deadline: string; endsOn: string };

export function conventionTodos(convs: Conv[], now: Date): TodoItem[] {
  const out: TodoItem[] = [];
  for (const c of convs) {
    if (c.state === "expiree") {
      out.push({
        kind: "convention_expiree",
        urgency: URGENCY.convention_expiree,
        title: `${c.communityName} — convention ${c.reference}`,
        reason: `Expirée depuis ${-c.daysLeft} jour${-c.daysLeft > 1 ? "s" : ""} (fin le ${frDate(c.endsOn)}) : renouveler ou clore.`,
        since: c.endsOn,
        href: `/espace/conventions/${c.id}`,
        cta: "Ouvrir",
      });
    } else if (c.state === "a_renouveler") {
      const late = c.deadline < iso(now);
      out.push({
        kind: "preavis",
        urgency: URGENCY.preavis,
        title: `${c.communityName} — convention ${c.reference}`,
        reason: late
          ? `Date limite de préavis dépassée (${frDate(c.deadline)}) ; fin le ${frDate(c.endsOn)}.`
          : `Préavis à donner avant le ${frDate(c.deadline)} ; fin dans ${c.daysLeft} jours.`,
        since: c.deadline,
        href: `/espace/conventions/${c.id}`,
        cta: "Décider",
      });
    }
  }
  return out;
}

type Ref = { id: string; fullName: string; communityId: string; communityName: string; retentionUntil: string };

/** Conservation des coordonnées d'un référent : échue (date passée), bientôt (30 jours ou moins), sinon rien. */
export function retentionState(retentionUntil: string, now: Date): "echue" | "bientot" | null {
  if (retentionUntil < iso(now)) return "echue";
  if (retentionUntil <= iso(new Date(now.getTime() + 30 * DAY))) return "bientot";
  return null;
}

export function retentionTodos(refs: Ref[], now: Date): TodoItem[] {
  return refs
    .filter((r) => retentionState(r.retentionUntil, now) !== null)
    .map((r) => ({
      kind: "conservation" as const,
      urgency: URGENCY.conservation,
      title: `${r.fullName} — ${r.communityName}`,
      reason: `Durée de conservation des coordonnées jusqu'au ${frDate(r.retentionUntil)} : renouveler le consentement ou effacer.`,
      since: r.retentionUntil,
      href: `/espace/communautes/${r.communityId}#referents`,
      cta: "Voir",
    }));
}

const GROUPS: Partial<Record<TodoKind, { plural: string; href: string; cta: string }>> = {
  cr_manquant: { plural: "comptes rendus manquants", href: "/espace/evenements?a_faire=compte-rendu", cta: "Voir la liste" },
  a_cloturer: { plural: "événements à clôturer", href: "/espace/evenements?a_faire=cloturer", cta: "Voir la liste" },
};

/** Au-delà de 2 tâches du même type répétitif, une seule ligne qui renvoie à la liste filtrée. */
export function groupTodos(items: TodoItem[]): TodoItem[] {
  const out: TodoItem[] = items.filter((i) => !GROUPS[i.kind]);
  for (const [kind, g] of Object.entries(GROUPS) as [TodoKind, NonNullable<(typeof GROUPS)[TodoKind]>][]) {
    const same = items.filter((i) => i.kind === kind).sort((a, b) => a.since.localeCompare(b.since));
    if (same.length <= 2) {
      out.push(...same);
      continue;
    }
    out.push({
      kind,
      urgency: same[0].urgency,
      title: `${same.length} ${g.plural}`,
      reason: `Le plus ancien : « ${same[0].title} », le ${frDate(same[0].since)}.`,
      since: same[0].since,
      // Même période que les tâches regroupées : la liste affiche exactement le nombre annoncé.
      href: `${g.href}&du=${same[0].since.slice(0, 10)}&au=${same[same.length - 1].since.slice(0, 10)}`,
      cta: g.cta,
    });
  }
  return out;
}

export function rankTodos(items: TodoItem[]): TodoItem[] {
  return [...items].sort((a, b) => b.urgency - a.urgency || a.since.localeCompare(b.since));
}
