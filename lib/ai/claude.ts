import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import {
  ConventionExtraction,
  EXTRACTION_PROMPT,
  EXTRACTION_SYSTEM,
  NOTE_REFUSAL,
  NOTE_TRUNCATED,
  SYSTEM_BASE,
  type Push,
  type StreamRequest,
} from "@/lib/ai/provider";

/**
 * Claude (API Anthropic) — Claude Opus 5.5, avec repli automatique côté serveur
 * si une requête est refusée. Utilisé quand ANTHROPIC_API_KEY est présente.
 */
export const CLAUDE_MODEL = "claude-opus-5-5";
const BETAS = ["server-side-fallback-2026-07-01"];

let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic());

/**
 * Texte en flux. Dans une conversation à plusieurs tours, le premier message (le contexte : l'archive)
 * est mis en cache pour les questions suivantes. Lève une erreur si le service échoue.
 */
export async function claudeStream(req: StreamRequest, push: Push): Promise<void> {
  const messages: Anthropic.Beta.BetaMessageParam[] = req.messages.map((m, i) =>
    i === 0 && m.role === "user" && req.messages.length > 1
      ? { role: "user", content: [{ type: "text", text: m.content, cache_control: { type: "ephemeral" } }] }
      : { role: m.role, content: m.content },
  );
  const stream = client().beta.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: req.maxTokens ?? 8000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: req.effort ?? "medium" },
    system: [{ type: "text", text: `${SYSTEM_BASE}\n\n${req.system}` }],
    messages,
  });
  stream.on("text", (t) => push(t));
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") push(NOTE_REFUSAL);
  else if (final.stop_reason === "max_tokens") push(NOTE_TRUNCATED);
}

export async function claudeExtract(file: { base64: string; mediaType: string }): Promise<ConventionExtraction> {
  const doc: Anthropic.Beta.BetaContentBlockParam =
    file.mediaType === "text/plain" // banc d'essai (npm run eval:ia) : convention déjà en texte
      ? { type: "text", text: Buffer.from(file.base64, "base64").toString("utf8") }
      : file.mediaType === "application/pdf"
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
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    betas: BETAS,
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(ConventionExtraction) },
    system: `${SYSTEM_BASE}\n\n${EXTRACTION_SYSTEM}`,
    messages: [{ role: "user", content: [doc, { type: "text", text: EXTRACTION_PROMPT }] }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) {
    throw new Error("Lecture impossible : le document n'a pas pu être analysé.");
  }
  return res.parsed_output;
}
