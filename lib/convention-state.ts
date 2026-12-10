/** Règles d'échéance des conventions (pures, testées dans tests/conventions.test.ts). */
import type { Convention } from "@/db/schema";
import { daysBetween, todayISO } from "@/lib/format";

export type ConventionState = "active" | "a_renouveler" | "expiree" | "resiliee" | "a_venir";

export const STATE_LABEL: Record<ConventionState, string> = {
  active: "En cours",
  a_renouveler: "Échéance proche",
  expiree: "Expirée",
  resiliee: "Résiliée",
  a_venir: "À venir",
};

export function conventionState(c: Pick<Convention, "startsOn" | "endsOn" | "noticeDays" | "terminatedOn">, today = todayISO()) {
  const daysLeft = daysBetween(today, c.endsOn);
  const deadline = new Date(Date.parse(c.endsOn + "T00:00:00Z") - c.noticeDays * 86400000).toISOString().slice(0, 10);
  const daysToDeadline = daysBetween(today, deadline);
  let state: ConventionState;
  if (c.terminatedOn && c.terminatedOn <= today) state = "resiliee";
  else if (c.startsOn > today) state = "a_venir";
  else if (daysLeft < 0) state = "expiree";
  else if (daysLeft <= c.noticeDays + 30) state = "a_renouveler";
  else state = "active";
  return { state, daysLeft, deadline, daysToDeadline };
}

const dayMonth = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** Une ligne d'état pour une convention (tuile de la fiche communauté). */
export function conventionSummary(c: {
  state: ConventionState;
  daysToDeadline: number;
  deadline: string;
  endsOn: string;
  startsOn: string;
}): { tone: "good" | "warn" | "crit" | "neutral"; text: string } {
  switch (c.state) {
    case "a_renouveler":
      return c.daysToDeadline < 0
        ? { tone: "warn", text: `préavis dépassé · fin le ${dayMonth.format(d(c.endsOn))}` }
        : { tone: "warn", text: `préavis avant le ${dayMonth.format(d(c.deadline))}` };
    case "active":
      return { tone: "good", text: `en cours jusqu'au ${fullDate.format(d(c.endsOn))}` };
    case "expiree":
      return { tone: "crit", text: `expirée le ${fullDate.format(d(c.endsOn))}` };
    case "a_venir":
      return { tone: "neutral", text: `commence le ${fullDate.format(d(c.startsOn))}` };
    default:
      return { tone: "neutral", text: "résiliée" };
  }
}

/** La convention à montrer pour une communauté : en cours (la plus tardive), sinon la dernière expirée, sinon une à venir. */
export function currentConvention<T extends { state: ConventionState; endsOn: string }>(list: T[]): T | null {
  const latest = (states: ConventionState[]) =>
    list.filter((c) => states.includes(c.state)).sort((a, b) => b.endsOn.localeCompare(a.endsOn))[0] ?? null;
  return latest(["active", "a_renouveler"]) ?? latest(["expiree"]) ?? latest(["a_venir"]);
}
