import { describe, expect, it } from "vitest";
import { bilanMarkdown, extractNumbers, highlightNumbers, knownNumbers, verifyNumbers, type BilanFacts } from "@/lib/bilan";

const facts: BilanFacts = {
  label: "du 1 janvier 2026 au 31 mars 2026",
  scope: "Communautés partenaires",
  events: 14,
  participants: 312,
  youth: 181,
  women: 97,
  hours: 1234.5,
  communities: 6,
  measuredShare: 41,
  prev: { events: 11, participants: 260 },
  top: [
    { name: "Lomé JS Collective", participants: 88 },
    { name: "Datalab Lomé", participants: 61 },
  ],
};

describe("extractNumbers", () => {
  it("lit les nombres à la française (espaces de milliers, virgule décimale)", () => {
    expect(extractNumbers("1 234 participants, 45 % de jeunes, 12,5 heures")).toEqual([1234, 45, 12.5]);
    expect(extractNumbers("1 234 et 1 234")).toEqual([1234, 1234]);
    // Espaces insécables produits par Intl.NumberFormat("fr-FR")
    expect(extractNumbers("1 234 et 2 345,5")).toEqual([1234, 2345.5]);
  });
});

describe("verifyNumbers", () => {
  it("une année s'écrit en quatre chiffres collés : « 2 064 » ou « 2 000 » restent des effectifs à vérifier", () => {
    const r = verifyNumbers("Depuis 2025, 2 064 heures de formation et 2 000 participants (1 999 l'an dernier).", [2046]);
    expect(r.map((x) => [x.raw, x.ok])).toEqual([
      ["2025", true],
      ["2 064", false],
      ["2 000", false],
      ["1 999", false],
    ]);
  });
  it("tout est juste quand les chiffres sont connus (et 0–10, années admises)", () => {
    expect(verifyNumbers("312 participants dont 58 % de jeunes en 2026", [312, 58]).every((r) => r.ok)).toBe(true);
    expect(verifyNumbers("3 communautés", []).every((r) => r.ok)).toBe(true);
  });
  it("un nombre inconnu est signalé", () => {
    expect(verifyNumbers("400 participants", [312]).find((r) => r.value === 400)?.ok).toBe(false);
  });
  it("un pourcentage est comparé à l'arrondi entier des parts", () => {
    expect(verifyNumbers("58,4 % de jeunes", [58]).every((r) => r.ok)).toBe(true);
    expect(verifyNumbers("61 % de jeunes", [58]).every((r) => r.ok)).toBe(false);
  });
});

describe("bilanMarkdown (sans IA)", () => {
  it("s'écrit avec la ponctuation française courante, sans tiret cadratin", () => {
    const md = bilanMarkdown(facts);
    expect(md).not.toContain("—");
    expect(md.split("\n")[0]).toBe(`# Bilan d'activité : ${facts.scope}`);
  });

  it("contient les chiffres de la période et la note de fiabilité", () => {
    const md = bilanMarkdown(facts);
    expect(md).toContain("312 participants");
    expect(md).toContain("mesurés");
    expect(md).toContain("41 % des participants comptés sont mesurés par QR");
    expect(md).toContain("Lomé JS Collective");
  });
  it("ordre : titre, synthèse, indicateurs, communautés, fiabilité", () => {
    const md = bilanMarkdown(facts);
    const idx = ["# ", "312 participants", "## Indicateurs", "## Communautés les plus actives", "## Fiabilité"].map((s) => md.indexOf(s));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
  it("compare à la période précédente (+20 %)", () => {
    expect(bilanMarkdown(facts)).toContain("+20 %");
  });
  it("chaque nombre du texte sans IA est vérifiable : aucun « à vérifier »", () => {
    const md = bilanMarkdown(facts);
    const bad = verifyNumbers(md, knownNumbers(facts)).filter((r) => !r.ok);
    expect(bad).toEqual([]);
  });
  it("période vide : pas de division par zéro, texte explicite", () => {
    const md = bilanMarkdown({ ...facts, events: 0, participants: 0, youth: 0, women: 0, hours: 0, communities: 0, measuredShare: 0, top: [] });
    expect(md).toContain("Aucun événement réalisé");
    expect(md).not.toContain("NaN");
  });
});

describe("highlightNumbers", () => {
  it("marque les nombres du texte, jamais ceux des balises ni des entités", () => {
    const { html, bad } = highlightNumbers('<p data-x="400">312 participants &amp; 400 inscrits&#39;</p>', [312]);
    expect(html).toContain('<mark class="num-ok">312</mark>');
    expect(html).toContain('<mark class="num-bad" title="à vérifier">400</mark>');
    expect(html).toContain('data-x="400"');
    expect(html).toContain("&#39;");
    expect(bad).toBe(1);
  });
});
