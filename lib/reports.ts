import type { Stats } from "@/lib/data";
import { EVENT_TYPES, fmtDate, fmtNum, pct } from "@/lib/format";

/** Faits chiffrés d'une période — base du bilan (contexte IA ET bilan de repli sans IA). */
export function factsMarkdown(stats: Stats, label: string, scopeName: string) {
  const L: string[] = [];
  L.push(`# Bilan d'activité — ${scopeName}`);
  L.push(`Période : ${label}`, "");
  L.push("## Chiffres clés");
  L.push(`- Événements réalisés : ${stats.eventsDone} (annulés : ${stats.eventsCancelled}, planifiés : ${stats.eventsPlanned})`);
  L.push(`- Participants : ${fmtNum(stats.participants)} (moyenne ${stats.eventsDone ? Math.round(stats.participants / stats.eventsDone) : 0} par événement)`);
  L.push(`- Jeunes de 15 à 35 ans : ${fmtNum(stats.youth)} (${pct(stats.youth, stats.participants)} %)`);
  L.push(`- Femmes : ${fmtNum(stats.women)} (${pct(stats.women, stats.participants)} %)`);
  L.push(`- Communautés actives sur la période : ${stats.activeCommunities}`);
  L.push(`- Comptes rendus disponibles : ${stats.reportCoverage} % des événements réalisés`, "");
  if (stats.communities.length > 1) {
    L.push("## Par communauté", "| Communauté | Événements | Participants | Jeunes | Femmes |", "|---|---|---|---|---|");
    for (const c of stats.communities)
      L.push(`| ${c.name} | ${c.events} | ${fmtNum(c.participants)} | ${pct(c.youth, c.participants)} % | ${pct(c.women, c.participants)} % |`);
    L.push("");
  }
  L.push("## Par format", "| Format | Événements | Participants |", "|---|---|---|");
  for (const t of stats.types) L.push(`| ${EVENT_TYPES[t.type] ?? t.type} | ${t.events} | ${fmtNum(t.participants)} |`);
  L.push("");
  const months = stats.months.filter((m) => m.events > 0);
  if (months.length) {
    const best = [...months].sort((a, b) => b.participants - a.participants)[0];
    L.push(`Mois le plus fréquenté : ${best.month} (${fmtNum(best.participants)} participants, ${best.events} événements).`, "");
  }
  const top = stats.events.filter((e) => e.status === "realise").sort((a, b) => b.participantsTotal - a.participantsTotal).slice(0, 5);
  if (top.length) {
    L.push("## Événements les plus suivis");
    for (const e of top) L.push(`- ${e.title} — ${e.communityName}, ${fmtDate(e.startsAt)} : ${e.participantsTotal} participants`);
  }
  return L.join("\n");
}

/** Extraits des comptes rendus (pour enrichir le bilan rédigé par l'IA). */
export function reportsExcerpts(stats: Stats, max = 40) {
  return stats.events
    .filter((e) => e.status === "realise" && e.report)
    .slice(-max)
    .map((e) => `### ${e.title} (${e.communityName}, ${fmtDate(e.startsAt)}, ${e.participantsTotal} participants)\n${(e.report ?? "").slice(0, 600)}`)
    .join("\n\n");
}
