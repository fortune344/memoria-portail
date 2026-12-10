/**
 * Notation de la lecture d'une convention par l'IA (script `npm run eval:ia`).
 * 15 champs notés ; `confidence` et `warnings` ne le sont pas.
 */

export const SCORED_FIELDS = [
  "title",
  "reference",
  "communityName",
  "object",
  "signedOn",
  "startsOn",
  "endsOn",
  "renewal",
  "noticeDays",
  "amountFcfa",
  "obligationsIft",
  "obligationsCommunity",
  "commitmentEventsPerYear",
  "signatoryIft",
  "signatoryCommunity",
] as const;

/** Valeur attendue : exacte (dates, nombres, modalités, référence, null) ou mots-clés pour un texte libre. */
export type Expected = string | number | null | { contient: string[] };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function matches(exp: Expected, got: unknown) {
  if (exp === null) return got === null || got === undefined || got === "";
  if (typeof exp === "number") return got === exp;
  if (typeof exp === "string") return typeof got === "string" && norm(got) === norm(exp);
  return typeof got === "string" && exp.contient.every((k) => norm(got).includes(norm(k)));
}

export function scoreExtraction(expected: Partial<Record<string, Expected>>, actual: Record<string, unknown>) {
  const fields = SCORED_FIELDS.filter((f) => f in expected);
  const wrong = fields.filter((f) => !matches(expected[f] as Expected, actual[f]));
  return { score: fields.length - wrong.length, total: fields.length, wrong };
}
