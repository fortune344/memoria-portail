import { z } from "zod";
import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { streamText, textResponse } from "@/lib/ai";
import { getStatsCompared, getCommunity } from "@/lib/data";
import { reportsExcerpts } from "@/lib/reports";
import { bilanContext } from "@/lib/bilan";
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

/**
 * Adaptation du bilan par l'IA (facultative). Le texte de référence est rédigé sans IA ;
 * l'IA ne reçoit que les chiffres de la base et des extraits de comptes rendus,
 * et chaque nombre de sa réponse est ensuite vérifié dans le navigateur.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Période invalide" }, 400);
  const d = parsed.data;
  if (d.from > d.to) return json({ error: "La date de début est après la date de fin." }, 400);
  const u = await apiGuard();
  if (u instanceof Response) return u;
  // Un responsable ne produit que le bilan de sa communauté.
  const communityId = u.role === "admin" ? d.communityId || undefined : (u.communityId ?? "∅");
  const { cur, prev } = await getStatsCompared({
    communityId,
    from: new Date(`${d.from}T00:00:00.000Z`),
    to: new Date(`${d.to}T23:59:59.999Z`),
  });
  const scope = communityId ? ((await getCommunity(communityId))?.name ?? "Communauté") : "Communautés partenaires de l'IFT";
  const label = `du ${fmtDate(d.from)} au ${fmtDate(d.to)}`;
  const ctx = bilanContext(cur, prev, label, scope);
  await audit(u, "ai.bilan", { entityType: "report", summary: `Bilan IA (${d.audience}) ${label} — ${scope}` });

  const stream = streamText({
    effort: "medium",
    maxTokens: 8000,
    system: `Tu rédiges ${AUDIENCE[d.audience]}, en français.
Format Markdown : un titre de niveau 1, puis des sections de niveau 2.
Analyse les tendances (formats qui fonctionnent, place des jeunes et des femmes, communautés moteurs ou en retrait), puis termine par 3 recommandations concrètes pour l'Institut.
RÈGLE ABSOLUE : n'écris AUCUN nombre qui ne figure pas tel quel dans « Bilan de référence » ou « Faits détaillés » (pas de moyenne, de total ou de pourcentage recalculé). Chaque nombre de ta réponse sera vérifié automatiquement contre la base.
Les comptes rendus servent uniquement à illustrer qualitativement. Ne nomme aucune personne.`,
    messages: [
      {
        role: "user",
        content: `Bilan de référence (rédigé sans IA, chiffres exacts) :\n\n${ctx.markdown}\n\nFaits détaillés (source : base Mémoria) :\n\n${ctx.detail}\n\nExtraits de comptes rendus :\n\n${reportsExcerpts(cur) || "(aucun)"}`,
      },
    ],
    fallbackText: () => ctx.markdown,
  });
  return textResponse(stream);
}
