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
