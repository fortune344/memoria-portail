import "server-only";
import { claudeExtract, claudeStream } from "@/lib/ai/claude";
import { geminiExtract, geminiStream } from "@/lib/ai/gemini";
import { aiProvider, type AiProvider, type ChatMessage, type Effort, type ConventionExtraction as Extraction } from "@/lib/ai/provider";
import { getSetting } from "@/lib/settings";

/**
 * Façade IA : les appelants n'importent aucun SDK.
 * - Fournisseur : Claude si ANTHROPIC_API_KEY, sinon Gemini (offre gratuite) si GEMINI_API_KEY, sinon repli.
 * - Repli : chaque fonction a un équivalent sans IA ; le portail reste entièrement utilisable.
 * - Minimisation : aucune coordonnée personnelle (référents) n'est jamais envoyée au modèle.
 */

export { aiProvider, ConventionExtraction, type AiProvider, type ChatMessage } from "@/lib/ai/provider";

export const aiEnabled = () => aiProvider() !== "repli";

export const PROVIDER_LABEL: Record<AiProvider, string> = { claude: "Claude (Anthropic)", gemini: "Gemini (Google, offre gratuite)", repli: "sans IA" };

/** Raison courte et compréhensible d'une panne du fournisseur. */
function describeError(e: unknown) {
  const status = (e as { status?: number } | null)?.status;
  const msg = e instanceof Error ? e.message : "";
  // Gemini répond 400 (et non 401) à une clé invalide.
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid/i.test(msg)) return "clé API refusée";
  if (status === 429) return "quota atteint, réessayez dans un instant";
  if (typeof status === "number") return `erreur du service (${status})`;
  if (/fetch|network|ECONN|ETIMEDOUT|timeout|abort/i.test(msg)) return "service injoignable";
  return "erreur inattendue";
}

/* ───────── Texte en flux (comptes rendus, bilans, réponses) ───────── */

export function streamText(opts: {
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
  effort?: Effort;
  fallbackText: () => string;
}): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const provider = aiProvider();
  if (provider === "repli") {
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
  const run = provider === "claude" ? claudeStream : geminiStream;
  let settle!: (mode: AiProvider) => void;
  const mode = new Promise<AiProvider>((resolve) => (settle = resolve));
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      let wrote = false;
      const push = (t: string) => {
        if (t && !wrote) {
          wrote = true;
          settle(provider);
        }
        ctrl.enqueue(enc.encode(t));
      };
      try {
        await run({ system: opts.system, messages: opts.messages, maxTokens: opts.maxTokens, effort: opts.effort }, push);
        settle(provider);
      } catch (e) {
        console.error(`[ia:${provider}]`, e);
        // Rien d'écrit par l'IA : tout le texte qui suit est le repli (une promesse ne se résout qu'une fois).
        settle("repli");
        push(`\n\n_L'IA est momentanément indisponible : ${describeError(e)}._\n\n`);
        push(opts.fallbackText());
      } finally {
        ctrl.close();
      }
    },
  });
  MODES.set(stream, mode);
  return stream;
}

/**
 * Mode réel de chaque flux : le fournisseur s'il a écrit au moins un fragment, « repli » s'il a échoué avant.
 * textResponse l'attend avant de poser l'en-tête (le flux, lui, est déjà lancé et garde ses fragments).
 */
const MODES = new WeakMap<ReadableStream<Uint8Array>, Promise<AiProvider>>();

export async function textResponse(stream: ReadableStream<Uint8Array>, provider: AiProvider = aiProvider()): Promise<Response> {
  const mode = provider === "repli" ? "repli" : await (MODES.get(stream) ?? provider);
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Memoria-AI": mode,
    },
  });
}

/* ───────── Lecture d'une convention papier (photo ou PDF) ───────── */

export async function extractConvention(file: { base64: string; mediaType: string }): Promise<Extraction> {
  const provider = aiProvider();
  if (provider === "repli") throw new Error("Aucune IA n'est configurée sur cette instance.");
  try {
    return await (provider === "claude" ? claudeExtract(file) : geminiExtract(file));
  } catch (e) {
    // Nos propres messages (« Lecture impossible… », « Lecture incomplète… ») sont déjà rédigés pour l'utilisateur.
    if (e instanceof Error && /^Lecture /.test(e.message)) throw e;
    console.error(`[ia:${provider}] lecture de convention`, e);
    throw new Error(`Lecture impossible : ${describeError(e)}.`);
  }
}

/** L'admin peut interdire l'envoi des conventions (confidentielles) à un fournisseur d'IA. */
export async function conventionsAiAllowed(): Promise<boolean> {
  return (await getSetting("ai.conventions_allowed")) === "true";
}
