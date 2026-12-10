/**
 * Bilan traçable : faits chiffrés d'une période, texte rédigé sans IA, et vérification
 * des nombres d'un texte (par exemple rédigé par l'IA) contre les chiffres de la base.
 * Fonctions pures : testées sans base ni réseau.
 */
import type { Stats } from "@/lib/data";
import { delta } from "@/lib/impact";
import { fmtNum, pct } from "@/lib/format";
import { factsMarkdown } from "@/lib/reports";

export type BilanFacts = {
  label: string;
  scope: string;
  events: number;
  participants: number;
  youth: number;
  women: number;
  hours: number;
  communities: number;
  measuredShare: number;
  prev: { events: number; participants: number };
  top: { name: string; participants: number }[];
};

export function bilanFacts(cur: Stats, prev: Stats, label: string, scope: string): BilanFacts {
  return {
    label,
    scope,
    events: cur.eventsDone,
    participants: cur.participants,
    youth: cur.youth,
    women: cur.women,
    hours: cur.hours,
    communities: cur.activeCommunities,
    measuredShare: cur.measuredShare,
    prev: { events: prev.eventsDone, participants: prev.participants },
    top: cur.communities.slice(0, 3).map((c) => ({ name: c.name, participants: c.participants })),
  };
}

const s = (n: number, one: string, many: string) => (n > 1 ? many : one);
/** Bornes des tranches d'âge citées dans les textes (« 15 à 35 ans »). */
const DEFINITIONS = [15, 24, 25, 35];

function comparison(f: BilanFacts): string {
  if (f.prev.participants === 0 && f.prev.events === 0) return "Aucun événement n'avait été réalisé sur la période précédente de même durée.";
  const d = delta(f.participants, f.prev.participants);
  const ref = `(${fmtNum(f.prev.participants)} ${s(f.prev.participants, "participant", "participants")}, ${fmtNum(f.prev.events)} ${s(f.prev.events, "événement", "événements")})`;
  if (d.pct === null) return `La période précédente de même durée ne comptait aucun participant ${ref}.`;
  if (d.pct === 0) return `C'est autant de participants que sur la période précédente de même durée ${ref}.`;
  return `C'est ${d.pct > 0 ? "+" : "−"}${Math.abs(d.pct)} % de participants par rapport à la période précédente de même durée ${ref}.`;
}

/** Texte du bilan, rédigé sans IA à partir des seuls chiffres : titre, synthèse, indicateurs, communautés, fiabilité. */
export function bilanMarkdown(f: BilanFacts): string {
  const L: string[] = [`# Bilan d'activité — ${f.scope}`, `*Période : ${f.label}*`, ""];
  if (f.events === 0) {
    L.push(`Aucun événement réalisé ${f.label}. ${comparison(f)}`, "");
  } else {
    L.push(
      `${f.scope} : ${fmtNum(f.events)} ${s(f.events, "événement réalisé", "événements réalisés")} ${f.label}, qui ont réuni ${fmtNum(f.participants)} ${s(f.participants, "participant", "participants")}, ` +
        `dont ${fmtNum(f.youth)} ${s(f.youth, "jeune", "jeunes")} de 15 à 35 ans (${pct(f.youth, f.participants)} %) et ${fmtNum(f.women)} ${s(f.women, "femme", "femmes")} (${pct(f.women, f.participants)} %). ${comparison(f)}`,
      "",
    );
  }
  L.push(
    "## Indicateurs",
    `- Événements réalisés : ${fmtNum(f.events)} (période précédente : ${fmtNum(f.prev.events)})`,
    `- Participants : ${fmtNum(f.participants)} (période précédente : ${fmtNum(f.prev.participants)})`,
  );
  if (f.events > 0) L.push(`- Moyenne par événement : ${fmtNum(Math.round(f.participants / f.events))} participants`);
  L.push(
    `- Jeunes de 15 à 35 ans : ${fmtNum(f.youth)}, soit ${pct(f.youth, f.participants)} %`,
    `- Femmes : ${fmtNum(f.women)}, soit ${pct(f.women, f.participants)} %`,
    `- Heures de formation dispensées : ${fmtNum(f.hours)} (participants × durée, quand l'heure de fin est connue)`,
    `- Communautés actives : ${fmtNum(f.communities)}`,
    "",
    "## Communautés les plus actives",
  );
  if (f.top.length === 0) L.push("Aucune communauté active sur la période.");
  else f.top.forEach((c, i) => L.push(`${i + 1}. ${c.name} — ${fmtNum(c.participants)} participants`));
  L.push(
    "",
    "## Fiabilité des chiffres",
    `${f.measuredShare} % des participants comptés sont mesurés par QR à l'entrée ; les autres (${100 - f.measuredShare} %) sont déclarés par les organisateurs. ` +
      "Pour chaque événement, Mémoria retient le plus grand des deux totaux, et chaque chiffre renvoie à la liste des événements qui le composent.",
  );
  return L.join("\n");
}

/** Tous les nombres que le bilan peut légitimement citer : valeurs, parts arrondies, écarts, période. */
export function knownNumbers(f: BilanFacts): number[] {
  const d = delta(f.participants, f.prev.participants);
  const set = new Set<number>([
    f.events,
    f.participants,
    f.youth,
    f.women,
    f.hours,
    f.communities,
    f.measuredShare,
    100 - f.measuredShare,
    f.prev.events,
    f.prev.participants,
    pct(f.youth, f.participants),
    pct(f.women, f.participants),
    Math.abs(d.diff),
    ...(d.pct === null ? [] : [Math.abs(d.pct)]),
    ...(f.events ? [Math.round(f.participants / f.events)] : []),
    ...f.top.map((c) => c.participants),
    ...extractNumbers(f.label),
    ...DEFINITIONS,
  ]);
  return [...set];
}

/* ───────────── Lecture et vérification des nombres ───────────── */

const NUM = /(?<![\p{L}\d.,])\d{1,3}(?:[    ]\d{3})+(?:,\d+)?(?![\d])|(?<![\p{L}\d.,])\d+(?:[,.]\d+)?(?![\d])/gu;
const parse = (raw: string) => Number(raw.replace(/[    ]/g, "").replace(",", "."));

type Hit = { raw: string; value: number; percent: boolean; index: number };
function scan(text: string): Hit[] {
  const out: Hit[] = [];
  for (const m of text.matchAll(NUM)) {
    const raw = m[0].replace(/[.,]$/, "");
    const after = text.slice((m.index ?? 0) + m[0].length);
    out.push({ raw, value: parse(raw), percent: /^[    ]*%/.test(after), index: m.index ?? 0 });
  }
  return out;
}

export function extractNumbers(text: string): number[] {
  return scan(text).map((h) => h.value);
}

function isOk(raw: string, value: number, percent: boolean, known: number[]): boolean {
  if (Number.isInteger(value) && value >= 0 && value <= 10) return true;
  // Une année s'écrit en quatre chiffres collés ; « 2 064 » est un effectif, à retrouver dans la base.
  if (/^(19|20|21)\d{2}$/.test(raw) && value >= 1990 && value <= 2100) return true;
  if (known.includes(value)) return true;
  return percent && known.includes(Math.round(value));
}

export function verifyNumbers(text: string, known: number[]): { raw: string; value: number; ok: boolean }[] {
  return scan(text).map((h) => ({ raw: h.raw, value: h.value, ok: isOk(h.raw, h.value, h.percent, known) }));
}

/**
 * Surligne les nombres d'un HTML déjà rendu : vert s'il est retrouvé dans la base, rouge « à vérifier » sinon.
 * Seul le texte est touché : jamais les balises, attributs ni entités (&#39;…).
 */
export function highlightNumbers(html: string, known: number[]): { html: string; bad: number } {
  let bad = 0;
  const out = html
    .split(/(<[^>]*>)/)
    .map((part) =>
      part.startsWith("<")
        ? part
        : part
            .split(/(&#?\w+;)/)
            .map((t) => {
              if (t.startsWith("&")) return t;
              let res = "";
              let last = 0;
              for (const h of scan(t)) {
                const ok = isOk(h.raw, h.value, h.percent, known);
                if (!ok) bad++;
                res += t.slice(last, h.index) + (ok ? `<mark class="num-ok">${h.raw}</mark>` : `<mark class="num-bad" title="à vérifier">${h.raw}</mark>`);
                last = h.index + h.raw.length;
              }
              return res + t.slice(last);
            })
            .join(""),
    )
    .join("");
  return { html: out, bad };
}

/**
 * Contexte complet d'un bilan, partagé par la page Impact et la route IA :
 * le texte sans IA, les faits détaillés transmis à l'IA, et la liste des nombres « connus »
 * (ceux du texte et ceux des faits détaillés : l'IA ne reçoit rien d'autre).
 */
export function bilanContext(cur: Stats, prev: Stats, label: string, scope: string) {
  const facts = bilanFacts(cur, prev, label, scope);
  const markdown = bilanMarkdown(facts);
  const detail = factsMarkdown(cur, label, scope);
  const known = [...new Set([...knownNumbers(facts), ...extractNumbers(detail)])];
  return { facts, markdown, detail, known };
}
