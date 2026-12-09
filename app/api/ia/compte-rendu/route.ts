import { z } from "zod";
import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { streamText, textResponse } from "@/lib/ai";
import { getCommunity } from "@/lib/data";
import { EVENT_TYPES } from "@/lib/format";

const Body = z.object({
  communityId: z.string(),
  title: z.string().max(200),
  type: z.string().max(30),
  date: z.string().max(20),
  venue: z.string().max(120),
  participantsTotal: z.coerce.number().int().min(0).default(0),
  participantsYouth: z.coerce.number().int().min(0).default(0),
  participantsWomen: z.coerce.number().int().min(0).default(0),
  notes: z.string().min(10, "Dictez ou saisissez quelques notes").max(12000),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 400);
  const d = parsed.data;
  const u = await apiGuard({ communityId: d.communityId });
  if (u instanceof Response) return u;
  const c = await getCommunity(d.communityId);
  await audit(u, "ai.report", { entityType: "community", entityId: d.communityId, summary: `Compte rendu généré par l'IA : « ${d.title} »` });

  const facts = `Événement : ${d.title}
Communauté : ${c?.name ?? "—"}
Format : ${EVENT_TYPES[d.type] ?? d.type}
Date : ${d.date} — Lieu : ${d.venue}
Participants déclarés : ${d.participantsTotal} (jeunes 15–35 ans : ${d.participantsYouth}, femmes : ${d.participantsWomen})`;

  const stream = streamText({
    effort: "low",
    maxTokens: 4000,
    system: `Tu rédiges le compte rendu officiel d'un événement accueilli à l'Institut, à partir de notes brutes (souvent dictées à l'oral, donc sans ponctuation ni structure).
Format Markdown, sans titre de niveau 1, avec exactement ces sections de niveau 2 : « Déroulé », « Participation », « Points marquants », « Suites à donner ».
Listes à puces concises. 150 à 300 mots. Reprends les chiffres déclarés tels quels. Ne cite aucune personne nommément (seulement des fonctions).`,
    messages: [{ role: "user", content: `${facts}\n\nNotes de l'organisateur :\n"""\n${d.notes}\n"""` }],
    fallbackText: () => fallbackReport(d),
  });
  return textResponse(stream);
}

function fallbackReport(d: z.infer<typeof Body>) {
  const sentences = d.notes
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+|\s+(?:ensuite|puis|après|et enfin)\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  return `## Déroulé
${sentences.slice(0, 5).map((s) => `- ${s.charAt(0).toUpperCase()}${s.slice(1)}`).join("\n")}

## Participation
${d.participantsTotal} participants, dont ${d.participantsYouth} jeunes de 15 à 35 ans et ${d.participantsWomen} femmes.

## Points marquants
${sentences.slice(5, 8).map((s) => `- ${s}`).join("\n") || "- À compléter."}

## Suites à donner
- À compléter.

_Mis en forme automatiquement (IA non configurée) : relisez et complétez._`;
}
