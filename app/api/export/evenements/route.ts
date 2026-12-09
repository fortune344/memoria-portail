import { apiGuard } from "@/lib/api";
import { audit } from "@/lib/authz";
import { listEvents } from "@/lib/data";
import { EVENT_TYPES, EVENT_STATUS, fmtDate } from "@/lib/format";

/** Export de l'historique : CSV (Excel / import Notion) ou Markdown. Périmètre limité au rôle. */
export async function GET(req: Request) {
  const u = await apiGuard();
  if (u instanceof Response) return u;
  const sp = new URL(req.url).searchParams;
  const year = sp.get("annee") ? Number(sp.get("annee")) : undefined;
  const communityId = u.role === "admin" ? sp.get("communaute") || undefined : (u.communityId ?? "∅");
  const list = await listEvents({
    communityId,
    type: sp.get("type") || undefined,
    status: sp.get("statut") || undefined,
    q: sp.get("q") || undefined,
    from: year ? new Date(Date.UTC(year, 0, 1)) : undefined,
    to: year ? new Date(Date.UTC(year, 11, 31, 23, 59)) : undefined,
    order: "asc",
    limit: 10000,
  });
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
        `- Participants : ${e.participantsTotal} (jeunes ${e.participantsYouth}, femmes ${e.participantsWomen})`,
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
  const head = ["Nom", "Date", "Communauté", "Format", "Statut", "Lieu", "Participants", "Jeunes (15-35)", "Femmes", "Résumé", "Compte rendu"];
  const rows = list.map((e) => [
    e.title,
    new Date(e.startsAt).toISOString().slice(0, 10),
    e.communityName,
    EVENT_TYPES[e.type],
    EVENT_STATUS[e.status],
    e.venue,
    e.participantsTotal,
    e.participantsYouth,
    e.participantsWomen,
    e.summary,
    e.report ?? "",
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="memoria-evenements-${stamp}.csv"` },
  });
}
