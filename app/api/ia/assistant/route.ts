import { z } from "zod";
import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { conventionsAiAllowed, streamText, textResponse } from "@/lib/ai";
import { listCommunities, listEvents } from "@/lib/data";
import { listConventions, STATE_LABEL } from "@/lib/conventions";
import { EVENT_TYPES, EVENT_STATUS, fmtDate } from "@/lib/format";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Question invalide" }, 400);
  const u = await apiGuard();
  if (u instanceof Response) return u;
  const isAdmin = u.role === "admin";
  const scopeId = isAdmin ? undefined : (u.communityId ?? "∅");

  // Contexte limité au périmètre du rôle ; jamais de coordonnées. Conventions : admins seulement,
  // et seulement si l'Institut autorise leur envoi à un fournisseur d'IA (réglage « Intégrations »).
  const withConventions = isAdmin && (await conventionsAiAllowed());
  const [comms, evts, convs] = await Promise.all([
    listCommunities(isAdmin ? {} : { ids: [scopeId!] }),
    listEvents({ communityId: scopeId, order: "asc", limit: 2000 }),
    withConventions ? listConventions() : Promise.resolve([]),
  ]);
  const ctx = [
    `# Communautés (${comms.length})`,
    ...comms.map((c) => `- ${c.name} (${c.acronym ?? ""}) — ${c.themes} — quartier ${c.quartier ?? "?"} — statut ${c.status} — créée en ${c.foundedYear ?? "?"}`),
    "",
    `# Événements (${evts.length})`,
    ...evts.map(
      (e) =>
        `- [${new Date(e.startsAt).toISOString().slice(0, 10)}] ${e.title} | ${e.communityName} | ${EVENT_TYPES[e.type]} | ${EVENT_STATUS[e.status]} | ${e.venue} | participants ${e.retained.total}, jeunes ${e.retained.youth}, femmes ${e.retained.women}${e.report ? ` | CR : ${e.report.replace(/\s+/g, " ").slice(0, 220)}` : " | pas de compte rendu"}`,
    ),
    ...(withConventions
      ? [
          "",
          `# Conventions (${convs.length}) — confidentiel, admins uniquement`,
          ...convs.map(
            (c) =>
              `- ${c.reference} | ${c.communityName} | du ${c.startsOn} au ${c.endsOn} | ${STATE_LABEL[c.state]} | préavis ${c.noticeDays} j (date limite ${c.deadline}) | ${c.renewal} | ${c.amountFcfa ?? "?"} FCFA | engagement ${c.commitment ? `${c.commitment.done} événements réalisés sur ${c.commitment.target} du ${c.commitment.periodStart} au ${c.commitment.periodEnd}` : "aucun"} | objet : ${c.object}`,
          ),
        ]
      : []),
  ].join("\n");

  const question = parsed.data.messages.at(-1)!.content;
  await audit(u, "ai.ask", { summary: `Question à l'assistant : « ${question.slice(0, 120)} »` });

  const stream = streamText({
    effort: "low",
    maxTokens: 3000,
    system: `Tu réponds aux questions de ${isAdmin ? "l'équipe de l'Institut" : "la ou le responsable d'une communauté"} sur l'archive Mémoria.
Réponses courtes et précises (Markdown léger, listes si utile), avec les chiffres exacts et les dates. Cite les événements concernés.
Si la question sort du périmètre de l'archive ou si l'information n'y est pas, dis-le simplement.
Aujourd'hui : ${fmtDate(new Date())}.`,
    messages: [
      { role: "user", content: `Archive Mémoria (données à jour) :\n\n${ctx}\n\nVoici l'archive. Je vais te poser des questions.` },
      { role: "assistant", content: "Entendu, j'ai l'archive sous les yeux. Quelle est votre question ?" },
      ...parsed.data.messages,
    ],
    fallbackText: () => fallbackAnswer(question, evts),
  });
  return textResponse(stream);
}

function fallbackAnswer(q: string, evts: Awaited<ReturnType<typeof listEvents>>) {
  const words = q
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const hits = evts
    .map((e) => ({ e, score: words.filter((w) => norm(`${e.title} ${e.communityName} ${e.type} ${e.report ?? ""}`).includes(w)).length }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  if (!hits.length) return "L'assistant IA n'est pas configuré sur ce déploiement, et la recherche simple n'a rien trouvé. Essayez avec d'autres mots-clés.";
  return `L'assistant IA n'est pas configuré : voici les événements qui correspondent à votre recherche.\n\n${hits
    .map(({ e }) => `- **${e.title}** — ${e.communityName}, ${fmtDate(e.startsAt)} (${e.retained.total} participants)`)
    .join("\n")}`;
}
