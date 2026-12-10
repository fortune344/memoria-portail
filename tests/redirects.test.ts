import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/redirects";

describe("safeNext", () => {
  it("garde un chemin de l'espace, avec ses paramètres", () => {
    expect(safeNext("/espace/evenements?page=2")).toBe("/espace/evenements?page=2");
    expect(safeNext("/espace")).toBe("/espace");
    expect(safeNext("/espace/")).toBe("/espace/");
    expect(safeNext("/espace?onglet=apres")).toBe("/espace?onglet=apres");
    expect(safeNext("/espace/impact#bilan")).toBe("/espace/impact#bilan");
  });

  it("refuse tout le reste et renvoie /espace", () => {
    for (const bad of ["//evil.com", "https://evil.com", "/connexion", "/espace\\..", "", null, undefined, "/espacex", "javascript:alert(1)"])
      expect(safeNext(bad)).toBe("/espace");
  });

  it("refuse les détours vers un autre site", () => {
    for (const bad of ["/espace//evil.com", "/espace/\\evil.com", "/espace/%2F%2Fevil.com", " /espace", "/espace\n/x", "/espace/../connexion"])
      expect(safeNext(bad)).toBe("/espace");
  });
});
