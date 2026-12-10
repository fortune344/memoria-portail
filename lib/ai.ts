import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

/**
 * Couche IA (Claude, API Anthropic).
 * - Modèle : Claude Opus 5.5, avec repli automatique côté serveur si une requête est refusée.
 * - Sans clé ANTHROPIC_API_KEY, chaque fonction a un repli déterministe : le portail reste utilisable.
 * - Minimisation : aucune coordonnée personnelle (référents) n'est jamais envoyée au modèle.
 */

export const AI_MODEL = "claude-opus-5-5";
const BETAS = ["server-side-fallback-2026-07-01"];

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic());

const SYSTEM_BASE = `Tu es l'assistant de « Mémoria », le portail de l'Institut français du Togo (IFT) qui archive les activités des communautés tech partenaires de Lomé.
Tu écris en français, dans un registre professionnel, clair et sobre, adapté à des rapports institutionnels.
Tu ne t'appuies que sur les informations fournies ; tu n'inventes jamais de chiffre, de nom ou de fait. Si une information manque, tu l'indiques.
Les dates sont exprimées à l'heure de Lomé (GMT). « Jeunes » = participants de 15 à 35 ans.`;

/* ───────── Texte en flux (comptes rendus, bilans, réponses) ───────── */

export function streamText(opts: {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  fallbackText: () => string;
}): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  if (!aiEnabled()) {
    const text = opts.fallbackText();
    return new ReadableStream({
      async start(ctrl) {
        // Restitution progressive du texte de repli, pour la même expérience.
        for (const chunk of text.match(/[\s\S]{1,24}/g) ?? []) {
          ctrl.enqueue(enc.encode(chunk));
          await new Promise((r) => setTimeout(r, 8));
        }
        ctrl.close();
      },
    });
  }
  return new ReadableStream({
    async start(ctrl) {
      try {
        const stream = client().beta.messages.stream({
          model: AI_MODEL,
          max_tokens: opts.maxTokens ?? 8000,
          betas: BETAS,
          fallbacks: "default",
          output_config: { effort: opts.effort ?? "medium" },
          system: [{ type: "text", text: `${SYSTEM_BASE}\n\n${opts.system}` }],
          messages: opts.messages,
        });
        stream.on("text", (t) => ctrl.enqueue(enc.encode(t)));
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          ctrl.enqueue(enc.encode("\n\n_La demande n'a pas pu être traitée par l'IA. Reformulez ou rédigez manuellement._"));
        } else if (final.stop_reason === "max_tokens") {
          ctrl.enqueue(enc.encode("\n\n_(texte tronqué : longueur maximale atteinte)_"));
        }
      } catch (e) {
        const msg =
          e instanceof Anthropic.AuthenticationError
            ? "clé API invalide"
            : e instanceof Anthropic.RateLimitError
              ? "trop de requêtes, réessayez dans un instant"
              : e instanceof Anthropic.APIError
                ? `erreur du service (${e.status ?? "réseau"})`
                : "erreur inattendue";
        console.error("[ia]", e);
        ctrl.enqueue(enc.encode(`\n\n_L'IA est momentanément indisponible : ${msg}._\n\n`));
        ctrl.enqueue(enc.encode(opts.fallbackText()));
      } finally {
        ctrl.close();
      }
    },
  });
}

export function textResponse(stream: ReadableStream<Uint8Array>, mode: "ia" | "repli" = aiEnabled() ? "ia" : "repli") {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Memoria-AI": mode,
    },
  });
}

/* ───────── Lecture d'une convention papier (photo ou PDF) ───────── */

export const ConventionExtraction = z.object({
  title: z.string().describe("Intitulé de la convention"),
  reference: z.string().nullable().describe("Numéro ou référence de la convention si présent"),
  communityName: z.string().nullable().describe("Nom de la communauté / association signataire"),
  object: z.string().describe("Objet de la convention, en une ou deux phrases"),
  signedOn: z.string().nullable().describe("Date de signature, format AAAA-MM-JJ"),
  startsOn: z.string().nullable().describe("Date de prise d'effet, format AAAA-MM-JJ"),
  endsOn: z.string().nullable().describe("Date de fin / échéance, format AAAA-MM-JJ. Calculer à partir de la durée si besoin."),
  renewal: z.enum(["aucun", "tacite", "expresse"]).describe("Modalité de renouvellement"),
  noticeDays: z.number().int().nullable().describe("Préavis en jours pour dénoncer ou renouveler"),
  amountFcfa: z.number().int().nullable().describe("Montant ou valorisation en FCFA, si mentionné"),
  obligationsIft: z.string().describe("Engagements de l'Institut français, en liste à puces courte"),
  obligationsCommunity: z.string().describe("Engagements de la communauté, en liste à puces courte"),
  commitmentEventsPerYear: z
    .number()
    .int()
    .nullable()
    .describe("Nombre d'événements que la communauté s'engage à organiser par an, s'il est écrit ; sinon null"),
  signatoryIft: z.string().nullable().describe("Signataire pour l'Institut (fonction)"),
  signatoryCommunity: z.string().nullable().describe("Signataire pour la communauté (fonction)"),
  confidence: z.enum(["haute", "moyenne", "faible"]).describe("Confiance globale dans la lecture du document"),
  warnings: z.array(z.string()).describe("Points illisibles, ambigus ou à vérifier par l'agent"),
});
export type ConventionExtraction = z.infer<typeof ConventionExtraction>;

export async function extractConvention(file: { base64: string; mediaType: string }): Promise<ConventionExtraction> {
  const doc: Anthropic.Beta.BetaContentBlockParam =
    file.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: file.base64 } }
      : {
          type: "image",
          source: {
            type: "base64",
            media_type: file.mediaType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
            data: file.base64,
          },
        };
  const res = await client().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(ConventionExtraction) },
    system: `${SYSTEM_BASE}

Tu lis des conventions de partenariat papier (photographiées ou scannées) entre l'Institut français du Togo et des communautés.
Extrais fidèlement les champs demandés. Les dates au format AAAA-MM-JJ. Si la fin n'est pas écrite mais qu'une durée l'est (ex. « deux ans à compter de la signature »), calcule-la et signale-le dans warnings.
N'invente rien : mets null et ajoute un avertissement quand une information est absente ou illisible.`,
    messages: [{ role: "user", content: [doc, { type: "text", text: "Extrais les informations de cette convention." }] }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) {
    throw new Error("Lecture impossible : le document n'a pas pu être analysé.");
  }
  return res.parsed_output;
}
