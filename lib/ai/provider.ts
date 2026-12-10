/**
 * Ce que les fournisseurs d'IA partagent : choix du fournisseur, consignes communes,
 * schéma de lecture d'une convention. Aucun SDK ici.
 */
import { z } from "zod";

export type AiProvider = "claude" | "gemini" | "repli";
export type ChatMessage = { role: "user" | "assistant"; content: string };
export type Effort = "low" | "medium" | "high";
export type StreamRequest = { system: string; messages: ChatMessage[]; maxTokens?: number; effort?: Effort };
/** Reçoit le texte au fil de l'eau. */
export type Push = (text: string) => void;

/** Claude si une clé Anthropic est présente, sinon Gemini (offre gratuite) si une clé Gemini l'est, sinon le repli sans IA. */
export function aiProvider(): AiProvider {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return "claude";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return "repli";
}

export const SYSTEM_BASE = `Tu es l'assistant de « Mémoria », le portail de l'Institut français du Togo (IFT) qui archive les activités des communautés tech partenaires de Lomé.
Tu écris en français, dans un registre professionnel, clair et sobre, adapté à des rapports institutionnels.
Tu ne t'appuies que sur les informations fournies ; tu n'inventes jamais de chiffre, de nom ou de fait. Si une information manque, tu l'indiques.
Les dates sont exprimées à l'heure de Lomé (GMT). « Jeunes » = participants de 15 à 35 ans.`;

/** Mentions ajoutées à la fin d'un texte quand le fournisseur s'arrête de lui-même. */
export const NOTE_REFUSAL = "\n\n_La demande n'a pas pu être traitée par l'IA. Reformulez ou rédigez manuellement._";
export const NOTE_TRUNCATED = "\n\n_(texte tronqué : longueur maximale atteinte)_";

/* ───────── Lecture d'une convention papier (photo ou PDF) ───────── */

export const EXTRACTION_SYSTEM = `Tu lis des conventions de partenariat papier (photographiées ou scannées) entre l'Institut français du Togo et des communautés.
Extrais fidèlement les champs demandés. Les dates au format AAAA-MM-JJ. Si la fin n'est pas écrite mais qu'une durée l'est (ex. « deux ans à compter de la signature »), calcule-la et signale-le dans warnings.
N'invente rien : mets null et ajoute un avertissement quand une information est absente ou illisible.`;
export const EXTRACTION_PROMPT = "Extrais les informations de cette convention.";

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

/**
 * Adapte un JSON Schema (issu de z.toJSONSchema) au sous-ensemble accepté par Gemini :
 * retire `$schema` et les bornes d'entiers implicites, et écrit `type: [X, "null"]` en `anyOf`.
 */
export function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (!schema || typeof schema !== "object") return schema;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === "$schema") continue;
    if (k === "properties" || k === "$defs") {
      out[k] = Object.fromEntries(Object.entries(v as object).map(([name, sub]) => [name, toGeminiSchema(sub)]));
    } else out[k] = toGeminiSchema(v);
  }
  // Bornes « entier sûr » ajoutées par Zod pour .int() : sans intérêt pour le modèle.
  if (out.minimum === Number.MIN_SAFE_INTEGER) delete out.minimum;
  if (out.maximum === Number.MAX_SAFE_INTEGER) delete out.maximum;
  if (Array.isArray(out.type)) {
    const types = out.type as string[];
    const { type: _t, description, ...rest } = out;
    void _t;
    const variants = types.map((t) => (t === "null" ? { type: "null" } : { ...rest, type: t }));
    return description ? { anyOf: variants, description } : { anyOf: variants };
  }
  return out;
}
