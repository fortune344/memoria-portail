/**
 * Conventions : suivi de l'engagement annuel et échéances en agenda (.ics).
 * Fonctions pures, testées dans tests/convention-extras.test.ts.
 */
import { fmtDate } from "@/lib/format";

const DAY = 86_400_000;
const toISO = (t: number) => new Date(t).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => toISO(Date.parse(iso + "T00:00:00Z") + n * DAY);

/** Même jour, n années plus tard ; un 29 février devient le 28 les années non bissextiles. */
function addYears(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
  return toISO(Date.UTC(y + n, m - 1, Math.min(d, last)));
}

/**
 * Où en est l'engagement « N événements par an » de la communauté signataire.
 * L'année suivie court d'une date anniversaire de la prise d'effet à la suivante.
 * La date de référence est aujourd'hui, ramenée dans la durée de la convention :
 * une convention expirée montre sa dernière année, une convention à venir sa première.
 * `doneEventDates` : dates (ISO) des événements réalisés de la communauté.
 */
export function commitmentProgress(
  c: { startsOn: string; endsOn: string; commitmentEventsPerYear: number | null },
  doneEventDates: string[],
  today: string,
): { done: number; target: number; periodStart: string; periodEnd: string } | null {
  const target = c.commitmentEventsPerYear ?? 0;
  if (target <= 0) return null;
  let ref = today < c.endsOn ? today : c.endsOn;
  if (ref < c.startsOn) ref = c.startsOn;
  let n = Number(ref.slice(0, 4)) - Number(c.startsOn.slice(0, 4));
  if (addYears(c.startsOn, n) > ref) n -= 1;
  n = Math.max(0, n);
  const periodStart = addYears(c.startsOn, n);
  const periodEnd = addDays(addYears(c.startsOn, n + 1), -1);
  const done = doneEventDates.filter((d) => {
    const day = d.slice(0, 10);
    return day >= periodStart && day <= periodEnd;
  }).length;
  return { done, target, periodStart, periodEnd };
}

export type CommitmentPace = "tenu" | "rythme" | "retard";

/**
 * Rythme de l'engagement : « tenu » si l'objectif est atteint ; sinon « retard » quand le nombre
 * réalisé est sous l'attendu au prorata du temps écoulé (arrondi à l'entier inférieur), « rythme » sinon.
 */
export function commitmentPace(
  p: { done: number; target: number; periodStart: string; periodEnd: string },
  today: string,
): CommitmentPace {
  if (p.done >= p.target) return "tenu";
  const start = Date.parse(p.periodStart + "T00:00:00Z");
  const length = (Date.parse(p.periodEnd + "T00:00:00Z") - start) / DAY + 1;
  const elapsed = Math.min(length, Math.max(0, (Date.parse(today + "T00:00:00Z") - start) / DAY));
  return p.done < Math.floor((p.target * elapsed) / length) ? "retard" : "rythme";
}

/* ───────────── Agenda (RFC 5545) ───────────── */

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDate = (iso: string) => iso.replace(/-/g, "");
const icsStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Plie une ligne à 75 octets (UTF-8), sans couper un caractère. */
function fold(line: string) {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const max = out.length === 0 ? 75 : 74; // une ligne de suite commence par une espace
    if (size + n > max) {
      out.push(cur);
      cur = "";
      size = 0;
    }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/**
 * Deux rappels d'agenda pour une convention : la date limite de préavis (échéance moins préavis)
 * et l'échéance elle-même. Ni montant ni signataire : le fichier peut quitter le registre.
 */
export function conventionIcs(
  c: { id: string; reference: string; title: string; endsOn: string; noticeDays: number },
  communityName: string,
  now: Date,
): string {
  const deadline = addDays(c.endsOn, -c.noticeDays);
  const stamp = icsStamp(now);
  const event = (uid: string, day: string, summary: string, description: string, alarm?: string) => [
    "BEGIN:VEVENT",
    `UID:${c.id}-${uid}@memoria`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDate(day)}`,
    `DTEND;VALUE=DATE:${icsDate(addDays(day, 1))}`,
    `SUMMARY:${icsText(summary)}`,
    `DESCRIPTION:${icsText(description)}`,
    "TRANSP:TRANSPARENT",
    ...(alarm ? ["BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P7D", `DESCRIPTION:${icsText(alarm)}`, "END:VALARM"] : []),
    "END:VEVENT",
  ];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Memoria//Conventions//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...event(
      "preavis",
      deadline,
      `Préavis de la convention ${c.reference}`,
      `Date limite pour décider du renouvellement de la convention « ${c.title} » avec ${communityName} (échéance le ${fmtDate(c.endsOn)}).`,
      `Dans 7 jours : date limite de préavis de la convention ${c.reference}.`,
    ),
    ...event("fin", c.endsOn, `Fin de la convention ${c.reference}`, `Échéance de la convention « ${c.title} » avec ${communityName}.`),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
