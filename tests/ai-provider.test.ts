import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Les fournisseurs réels ne sont jamais appelés : on simule leurs flux.
const { geminiStream, claudeStream, geminiExtract } = vi.hoisted(() => ({ geminiStream: vi.fn(), claudeStream: vi.fn(), geminiExtract: vi.fn() }));
vi.mock("@/lib/ai/gemini", () => ({ geminiStream, geminiExtract }));
vi.mock("@/lib/ai/claude", () => ({ claudeStream, claudeExtract: vi.fn() }));

import { z } from "zod";
import { aiProvider, extractConvention, streamText, textResponse } from "@/lib/ai";
import { ConventionExtraction, toGeminiSchema } from "@/lib/ai/provider";

const read = async (s: ReadableStream<Uint8Array>) => new Response(s).text();
const keys = (k: { claude?: string; gemini?: string }) => {
  vi.stubEnv("ANTHROPIC_API_KEY", k.claude ?? "");
  vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "");
  vi.stubEnv("GEMINI_API_KEY", k.gemini ?? "");
};
const opts = (fallback = "Texte de repli : 3 102 participants.") => ({
  system: "s",
  messages: [{ role: "user" as const, content: "q" }],
  fallbackText: () => fallback,
});

beforeEach(() => {
  geminiStream.mockReset();
  claudeStream.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("aiProvider", () => {
  it("vaut « repli » sans aucune clé", () => {
    keys({});
    expect(aiProvider()).toBe("repli");
  });
  it("vaut « gemini » avec la seule clé Gemini", () => {
    keys({ gemini: "g" });
    expect(aiProvider()).toBe("gemini");
  });
  it("préfère Claude quand les deux clés sont présentes", () => {
    keys({ claude: "c", gemini: "g" });
    expect(aiProvider()).toBe("claude");
  });
});

describe("streamText", () => {
  it("en repli, restitue exactement le texte de repli, sans appeler de fournisseur", async () => {
    keys({});
    const text = "## Bilan\n\nAccents é è à, espaces fines 3 102 et longue ligne ".repeat(5);
    expect(await read(streamText(opts(text)))).toBe(text);
    expect(geminiStream).not.toHaveBeenCalled();
    expect(claudeStream).not.toHaveBeenCalled();
  });

  it("transmet le flux du fournisseur choisi", async () => {
    keys({ gemini: "g" });
    geminiStream.mockImplementation(async (_o: unknown, push: (t: string) => void) => {
      push("Bonjour ");
      push("Lomé");
    });
    expect(await read(streamText(opts()))).toBe("Bonjour Lomé");
    expect(geminiStream).toHaveBeenCalledOnce();
  });

  it("si le fournisseur échoue, garde le début, signale l'indisponibilité puis donne le repli", async () => {
    keys({ claude: "c" });
    claudeStream.mockImplementation(async (_o: unknown, push: (t: string) => void) => {
      push("Début");
      throw Object.assign(new Error("quota"), { status: 429 });
    });
    const out = await read(streamText(opts("REPLI")));
    expect(out.startsWith("Début\n\n_L'IA est momentanément indisponible")).toBe(true);
    expect(out.endsWith("REPLI")).toBe(true);
  });
});

describe("erreurs lisibles", () => {
  // Réponse réelle de l'API Gemini à une clé invalide : statut 400, et non 401.
  const badKey = Object.assign(
    new Error('{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT","details":[{"reason":"API_KEY_INVALID"}]}}'),
    { status: 400 },
  );

  it("une clé Gemini invalide est annoncée comme une clé refusée, pas comme une erreur 400", async () => {
    keys({ gemini: "g" });
    geminiStream.mockRejectedValue(badKey);
    const out = await read(streamText(opts("REPLI")));
    expect(out).toContain("_L'IA est momentanément indisponible : clé API refusée._");
  });

  it("la lecture d'une convention échoue avec une phrase courte, jamais le JSON brut du fournisseur", async () => {
    keys({ gemini: "g" });
    geminiExtract.mockRejectedValue(badKey);
    await expect(extractConvention({ base64: "", mediaType: "application/pdf" })).rejects.toThrow(/^Lecture impossible : clé API refusée\.$/);
  });

  it("garde tel quel un message déjà rédigé pour l'utilisateur", async () => {
    keys({ gemini: "g" });
    geminiExtract.mockRejectedValue(new Error("Lecture incomplète : la réponse de l'IA ne suit pas le format attendu."));
    await expect(extractConvention({ base64: "", mediaType: "application/pdf" })).rejects.toThrow("Lecture incomplète : la réponse de l'IA ne suit pas le format attendu.");
  });
});

describe("toGeminiSchema", () => {
  // Mots-clés JSON Schema acceptés par responseJsonSchema (doc @google/genai, GenerationConfig).
  const ALLOWED = new Set(["$id", "$defs", "$ref", "$anchor", "type", "format", "title", "description", "enum", "items", "prefixItems", "minItems", "maxItems", "minimum", "maximum", "anyOf", "oneOf", "properties", "additionalProperties", "required", "propertyOrdering"]);
  const schemaKeys = (s: unknown, out = new Set<string>()): Set<string> => {
    if (Array.isArray(s)) s.forEach((x) => schemaKeys(x, out));
    else if (s && typeof s === "object") {
      for (const [k, v] of Object.entries(s)) {
        out.add(k);
        if (k === "properties" || k === "$defs") Object.values(v as object).forEach((x) => schemaKeys(x, out));
        else schemaKeys(v, out);
      }
    }
    return out;
  };

  it("ne garde que les mots-clés acceptés par Gemini, et écrit les champs nullables en anyOf", () => {
    const s = toGeminiSchema(z.toJSONSchema(ConventionExtraction)) as { properties: Record<string, unknown>; required: string[] };
    const unknown = [...schemaKeys(s)].filter((k) => !ALLOWED.has(k));
    expect(unknown).toEqual([]);
    expect(JSON.stringify(s)).not.toMatch(/"type":\[/);
    expect(s.properties.reference).toMatchObject({ anyOf: [{ type: "string" }, { type: "null" }] });
    expect(s.required).toContain("commitmentEventsPerYear");
  });
});

describe("textResponse", () => {
  it("pose X-Memoria-AI selon le fournisseur actif", async () => {
    keys({ gemini: "g" });
    const res = await textResponse(new Response("x").body!);
    expect(res.headers.get("X-Memoria-AI")).toBe("gemini");
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    keys({});
    expect((await textResponse(new Response("x").body!)).headers.get("X-Memoria-AI")).toBe("repli");
  });

  it("nomme le fournisseur quand il a réellement écrit", async () => {
    keys({ gemini: "g" });
    geminiStream.mockImplementation(async (_o: unknown, push: (t: string) => void) => push("Bonjour"));
    const res = await textResponse(streamText(opts()));
    expect(res.headers.get("X-Memoria-AI")).toBe("gemini");
    expect(await res.text()).toBe("Bonjour");
  });

  // Quota atteint ou clé refusée pendant la finale : le texte est celui du repli, il doit être annoncé « sans IA ».
  it("annonce le repli quand le fournisseur échoue avant d'avoir écrit", async () => {
    keys({ gemini: "g" });
    geminiStream.mockRejectedValue(Object.assign(new Error("quota"), { status: 429 }));
    const res = await textResponse(streamText(opts("REPLI")));
    expect(res.headers.get("X-Memoria-AI")).toBe("repli");
    expect(await res.text()).toContain("REPLI");
  });
});
