import { z } from "zod";
import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { streamText, textResponse } from "@/lib/ai";
import { getStats, getCommunity } from "@/lib/data";
import { factsMarkdown, reportsExcerpts } from "@/lib/reports";
import { fmtDate } from "@/lib/format";

const Body = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  communityId: z.string().optional(),
  audience: z.enum(["rapport", "synthese", "partenaires"]).default("rapport"),
});

const AUDIENCE: Record<string, string> = {
  rapport: "un rapport d'activité institutionnel (600 à 900 mots) destiné à la direction de l'Institut et au réseau des Instituts français",
  synthese: "une synthèse d'une page (250 à 350 mots), percutante, pour une réunion de direction",
  partenaires: "un texte de valorisation (300 à 450 mots) destiné aux partenaires et bailleurs, qui met en avant l'impact sur la jeunesse",
};

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Période invalide" }, 400);
  const d = parsed.data;
  const u = await apiGuard();
  if (u instanceof Response) return u;
  // Un responsable ne produit que le bilan de sa communauté
  const communityId = u.role === "admin" ? d.communityId || undefined : (u.communityId ?? "∅");
  const stats = await getStats({ communityId, from: new Date(d.from + "T00:00:00Z"), to: new Date(d.to + "T23:59:59Z") });
  const scope = communityId ? ((await getCommunity(communityId))?.name ?? "Communauté") : "Communautés partenaires de l'IFT";
  const label = `du ${fmtDate(d.from)} au ${fmtDate(d.to)}`;
  const facts = factsMarkdown(stats, label, scope);
  await audit(u, "ai.bilan", { entityType: "report", summary: `Bilan IA (${d.audience}) ${label} — ${scope}` });

  const stream = streamText({
    effort: "medium",
    maxTokens: 8000,
    system: `Tu rédiges ${AUDIENCE[d.audience]}.
Format Markdown : un titre de niveau 1, puis des sections de niveau 2. Inclus un tableau Markdown des chiffres clés.
Analyse les tendances (formats qui fonctionnent, place des jeunes et des femmes, communautés moteurs ou en retrait), puis termine par 3 recommandations concrètes pour l'Institut.
Utilise UNIQUEMENT les chiffres fournis dans « Faits chiffrés » ; les comptes rendus servent à illustrer qualitativement.`,
    messages: [
      {
        role: "user",
        content: `Faits chiffrés (source : base Mémoria) :\n\n${facts}\n\nExtraits de comptes rendus :\n\n${reportsExcerpts(stats) || "(aucun)"}`,
      },
    ],
    fallbackText: () => `${facts}\n\n_Bilan chiffré généré sans IA (clé API non configurée)._`,
  });
  return textResponse(stream);
}
