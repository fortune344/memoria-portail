import { describe, expect, it } from "vitest";
import { initials, inkOn } from "@/lib/monogram";

describe("initials", () => {
  it("deux mots significatifs, sans les petits mots", () => {
    expect(initials("Datalab Lomé")).toBe("DL");
    expect(initials("Les Pros de la Tech")).toBe("PT");
    expect(initials("L'atelier du code")).toBe("AC");
  });
  it("un seul mot : ses deux premières lettres", () => {
    expect(initials("TechSœurs")).toBe("TE");
  });
});

describe("inkOn", () => {
  it("texte blanc sur une couleur foncée, encre sur une couleur claire", () => {
    expect(inkOn("#1d3f8f")).toBe("#ffffff");
    expect(inkOn("#f2a600")).toBe("#0f1115");
    expect(inkOn("#00b894")).toBe("#0f1115");
  });
});
