import { describe, expect, it, vi } from "vitest";

// Base factice : toute lecture renverrait le titre d'un événement d'une autre communauté.
vi.mock("@/lib/db", () => {
  const chain = { from: () => chain, where: () => chain, limit: async () => [{ title: "Titre d'une autre communauté" }] };
  return { db: { select: () => chain }, dbKind: "pglite", ensureDb: async () => {} };
});
vi.mock("@/lib/authz", () => ({
  requireEventAccess: vi.fn(async () => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

const { generateMetadata } = await import("@/app/espace/evenements/[id]/page");

describe("titre de l'onglet d'une fiche événement", () => {
  it("hors périmètre, le titre n'est jamais lu : le contrôle d'accès passe avant", async () => {
    await expect(generateMetadata({ params: Promise.resolve({ id: "e-041" }) })).rejects.toThrow("404");
  });
});
