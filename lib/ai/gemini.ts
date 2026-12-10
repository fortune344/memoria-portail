import "server-only";
import { FinishReason, GoogleGenAI, ThinkingLevel, type Content } from "@google/genai";
import { z } from "zod";
import {
  ConventionExtraction,
  EXTRACTION_PROMPT,
  EXTRACTION_SYSTEM,
  NOTE_REFUSAL,
  NOTE_TRUNCATED,
  SYSTEM_BASE,
  toGeminiSchema,
  type Effort,
  type Push,
  type StreamRequest,
} from "@/lib/ai/provider";

/**
 * Gemini (API Google, offre gratuite) — utilisé quand GEMINI_API_KEY est présente sans clé Anthropic.
 * Modèle par défaut : gemini-3-flash-preview, le modèle texte et documents recommandé par le SDK
 * qui dispose d'une offre gratuite ; GEMINI_MODEL permet d'en changer sans toucher au code.
 * Attention : sur l'offre gratuite, Google peut utiliser les contenus envoyés pour améliorer ses produits.
 */
export const geminiModel = () => process.env.GEMINI_MODEL || "gemini-3-flash-preview";

let _client: GoogleGenAI | null = null;
const client = () =>
  (_client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    // Une interface en direct ne peut pas attendre 5 essais espacés jusqu'à une minute.
    httpOptions: { timeout: 90_000, retryOptions: { attempts: 2 } },
  }));

const THINKING: Record<Effort, ThinkingLevel> = { low: ThinkingLevel.LOW, medium: ThinkingLevel.MEDIUM, high: ThinkingLevel.HIGH };

const toContents = (req: StreamRequest): Content[] =>
  req.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));

/** Texte en flux. Lève une erreur si le service échoue. */
export async function geminiStream(req: StreamRequest, push: Push): Promise<void> {
  const stream = await client().models.generateContentStream({
    model: geminiModel(),
    contents: toContents(req),
    config: {
      systemInstruction: `${SYSTEM_BASE}\n\n${req.system}`,
      maxOutputTokens: req.maxTokens ?? 8000,
      thinkingConfig: { thinkingLevel: THINKING[req.effort ?? "medium"] },
    },
  });
  let finish: FinishReason | undefined;
  for await (const chunk of stream) {
    const t = chunk.text;
    if (t) push(t);
    finish = chunk.candidates?.[0]?.finishReason ?? finish;
  }
  if (finish === FinishReason.MAX_TOKENS) push(NOTE_TRUNCATED);
  else if (finish && finish !== FinishReason.STOP) push(NOTE_REFUSAL);
}

const SCHEMA = toGeminiSchema(z.toJSONSchema(ConventionExtraction));

export async function geminiExtract(file: { base64: string; mediaType: string }): Promise<ConventionExtraction> {
  const res = await client().models.generateContent({
    model: geminiModel(),
    contents: [
      {
        role: "user",
        parts: [
          file.mediaType === "text/plain" // banc d'essai (npm run eval:ia) : convention déjà en texte
            ? { text: Buffer.from(file.base64, "base64").toString("utf8") }
            : { inlineData: { data: file.base64, mimeType: file.mediaType } },
          { text: EXTRACTION_PROMPT },
        ],
      },
    ],
    config: {
      systemInstruction: `${SYSTEM_BASE}\n\n${EXTRACTION_SYSTEM}`,
      responseMimeType: "application/json",
      responseJsonSchema: SCHEMA,
      maxOutputTokens: 8000,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
  const text = res.text;
  if (!text) throw new Error("Lecture impossible : le document n'a pas pu être analysé.");
  const parsed = ConventionExtraction.safeParse(JSON.parse(text));
  if (!parsed.success) throw new Error("Lecture incomplète : la réponse de l'IA ne suit pas le format attendu.");
  return parsed.data;
}
