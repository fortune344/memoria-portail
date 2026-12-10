import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SCORED_FIELDS, scoreExtraction } from "@/lib/ai/eval";

describe("conventions fictives du banc d'essai", () => {
  const dir = path.resolve("tests/fixtures/conventions");
  const docs = readdirSync(dir).filter((f) => f.endsWith(".md"));
  it("trois documents, chacun avec ses 15 champs attendus", () => {
    expect(docs).toHaveLength(3);
    for (const f of docs) {
      const expected = JSON.parse(readFileSync(path.join(dir, f.replace(/\.md$/, ".attendu.json")), "utf8"));
      expect(Object.keys(expected).sort()).toEqual([...SCORED_FIELDS].sort());
      expect(readFileSync(path.join(dir, f), "utf8")).toMatch(/fictif/);
    }
  });
});

const actual = {
  title: "Convention de partenariat — Datalab Lomé",
  reference: "IFT-CONV-2026-014",
  communityName: "Association Datalab Lomé",
  object: "Mise à disposition de la médiathèque pour des ateliers de données ouvertes.",
  signedOn: "2026-03-02",
  startsOn: "2026-03-15",
  endsOn: "2028-03-14",
  renewal: "tacite",
  noticeDays: 90,
  amountFcfa: 1200000,
  obligationsIft: "- Salle équipée\n- Communication",
  obligationsCommunity: "- Six ateliers par an\n- Compte rendu sous 15 jours",
  commitmentEventsPerYear: 6,
  signatoryIft: "Directrice déléguée (fictive)",
  signatoryCommunity: "Président de l'association",
  confidence: "haute",
  warnings: [],
};

describe("scoreExtraction", () => {
  it("note 15 champs, ni plus ni moins", () => {
    expect(SCORED_FIELDS).toHaveLength(15);
    expect(SCORED_FIELDS).not.toContain("confidence");
    expect(SCORED_FIELDS).not.toContain("warnings");
  });

  it("compare exactement dates, nombres et modalités ; par mots-clés les textes libres", () => {
    const expected = {
      title: { contient: ["datalab"] },
      reference: "IFT-CONV-2026-014",
      communityName: { contient: ["datalab", "lome"] },
      object: { contient: ["mediatheque", "donnees ouvertes"] },
      signedOn: "2026-03-02",
      startsOn: "2026-03-15",
      endsOn: "2028-03-14",
      renewal: "tacite",
      noticeDays: 90,
      amountFcfa: 1200000,
      obligationsIft: { contient: ["salle"] },
      obligationsCommunity: { contient: ["six ateliers", "15 jours"] },
      commitmentEventsPerYear: 6,
      signatoryIft: { contient: ["directrice"] },
      signatoryCommunity: { contient: ["president"] },
    };
    const r = scoreExtraction(expected, actual);
    expect(r.score).toBe(15);
    expect(r.wrong).toEqual([]);
  });

  it("compte faux une date décalée, un nombre manquant ou un mot-clé absent, et le dit", () => {
    const expected = {
      title: { contient: ["datalab"] },
      reference: "IFT-CONV-2026-014",
      communityName: { contient: ["datalab"] },
      object: { contient: ["mediatheque"] },
      signedOn: "2026-03-02",
      startsOn: "2026-03-15",
      endsOn: "2028-03-15",
      renewal: "tacite",
      noticeDays: 90,
      amountFcfa: null,
      obligationsIft: { contient: ["salle"] },
      obligationsCommunity: { contient: ["douze ateliers"] },
      commitmentEventsPerYear: 6,
      signatoryIft: { contient: ["directrice"] },
      signatoryCommunity: { contient: ["president"] },
    };
    const r = scoreExtraction(expected, actual);
    expect(r.score).toBe(12);
    expect(r.wrong).toEqual(["endsOn", "amountFcfa", "obligationsCommunity"]);
  });

  it("accepte null attendu et null lu ; ignore la casse, les accents et les espaces autour de la référence", () => {
    const r = scoreExtraction(
      { reference: "ift-conv-2026-014", amountFcfa: null, commitmentEventsPerYear: null },
      { ...actual, reference: " IFT-CONV-2026-014 ", amountFcfa: null, commitmentEventsPerYear: null },
    );
    expect(r.wrong).toEqual([]);
  });
});
