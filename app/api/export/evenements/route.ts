import { apiGuard } from "@/lib/api";
import { audit } from "@/lib/authz";
import { listEvents } from "@/lib/data";
import { filtersFromParams, type EventListParams } from "@/lib/events-view";
import { EVENT_TYPES, EVENT_STATUS, fmtDate } from "@/lib/format";

/** Export de l'historique : CSV (Excel / import Notion) ou Markdown. Périmètre limité au rôle. */
export async function GET(req: Request) {
  const u = await apiGuard();
  if (u instanceof Response) return u;
  const sp = new URL(req.url).searchParams;
  // Mêmes filtres que la liste à l'écran ; le périmètre vient du rôle, jamais de l'URL.
  const params = Object.fromEntries(sp.entries()) as EventListParams;
  const list = await listEvents({ ...filtersFromParams(params, u), order: "asc", limit: 10000 });
  const format = sp.get("format") === "md" ? "md" : "csv";
  await audit(u, "export.events", { summary: `Export ${format.toUpperCase()} de ${list.length} événements` });
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "md") {
    const md = [
      `# Historique des événements — export du ${fmtDate(new Date())}`,
      "",
      ...list.flatMap((e) => [
        `## ${e.title}`,
        `- Communauté : ${e.communityName}`,
        `- Date : ${fmtDate(e.startsAt)} — ${e.venue}`,
        `- Format : ${EVENT_TYPES[e.type]} · Statut : ${EVENT_STATUS[e.status]}`,
        `- Participants : ${e.retained.total} (jeunes ${e.retained.youth}, femmes ${e.retained.women}) — ${e.retained.source === "mesure" ? "mesuré par QR" : "déclaré"}`,
        "",
        e.report ?? "_Pas de compte rendu._",
        "",
      ]),
    ].join("\n");
    return new Response(md, {
      headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="memoria-evenements-${stamp}.md"` },
    });
  }

  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["Nom", "Date", "Communauté", "Format", "Statut", "Lieu", "Participants", "Jeunes (15-35)", "Femmes", "Source des chiffres", "Résumé", "Compte rendu"];
  const rows = list.map((e) => [
    e.title,
    new Date(e.startsAt).toISOString().slice(0, 10),
    e.communityName,
    EVENT_TYPES[e.type],
    EVENT_STATUS[e.status],
    e.venue,
    e.retained.total,
    e.retained.youth,
    e.retained.women,
    e.retained.source === "mesure" ? "mesuré (QR)" : "déclaré",
    e.summary,
    e.report ?? "",
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="memoria-evenements-${stamp}.csv"` },
  });
}
