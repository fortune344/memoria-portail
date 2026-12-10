import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});
const { req } = vi.hoisted(() => ({ req: { headers: new Headers(), session: null as null | { user: { id: string } } } }));
vi.mock("next/headers", () => ({ headers: async () => req.headers }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => req.session } } }));

import { db } from "@/lib/db";
import { user } from "@/db/schema";
import { requireUser } from "@/lib/authz";

const redirectedTo = async (p: Promise<unknown>) => {
  const e = (await p.then(() => null, (x: unknown) => x)) as { digest?: string } | null;
  return e?.digest?.split(";")[2] ?? null;
};

beforeEach(() => {
  req.headers = new Headers();
  req.session = null;
});

describe("requireUser sans session valide", () => {
  it("cookie présent mais session refusée : « session expirée », avec la page à retrouver", async () => {
    req.headers = new Headers({ cookie: "better-auth.session_token=perime", "x-memoria-path": "/espace/impact" });
    expect(await redirectedTo(requireUser())).toBe("/connexion?raison=expiree&suite=%2Fespace%2Fimpact");
  });

  it("sans cookie : connexion simple, la page est gardée", async () => {
    req.headers = new Headers({ "x-memoria-path": "/espace/evenements?page=2" });
    expect(await redirectedTo(requireUser())).toBe("/connexion?suite=%2Fespace%2Fevenements%3Fpage%3D2");
  });

  it("un chemin douteux n'est pas repris", async () => {
    req.headers = new Headers({ cookie: "better-auth.session_token=perime", "x-memoria-path": "//evil.com" });
    expect(await redirectedTo(requireUser())).toBe("/connexion?raison=expiree");
  });
});

describe("mot de passe provisoire", () => {
  it("toute page de l'espace renvoie vers « Mon compte » tant que le mot de passe n'est pas changé", async () => {
    await db.insert(user).values({ id: "u-prov", name: "Yao", email: "yao@exemple.tg", role: "responsable", mustChangePassword: true });
    req.session = { user: { id: "u-prov" } };
    for (const path of ["/espace", "/espace/impact", "/espace/comptes", "/espace/compte-x"]) {
      req.headers = new Headers({ "x-memoria-path": path });
      expect(await redirectedTo(requireUser())).toBe("/espace/compte?premiere=1");
    }
    for (const path of ["/espace/compte", "/espace/compte?premiere=1"]) {
      req.headers = new Headers({ "x-memoria-path": path });
      await expect(requireUser()).resolves.toMatchObject({ id: "u-prov", mustChangePassword: true });
    }
  });
});

describe("accès refusé", () => {
  it("le journal note la page visée, sans les paramètres", async () => {
    const { auditLog } = await import("@/db/schema");
    const { desc } = await import("drizzle-orm");
    const { requireAdmin, requireCommunityAccess } = await import("@/lib/authz");
    await db.insert(user).values({ id: "u-resp-x", name: "Kossi", email: "kossi@exemple.tg", role: "responsable", communityId: "c-ljc" });
    req.session = { user: { id: "u-resp-x" } };
    req.headers = new Headers({ "x-memoria-path": "/espace/conventions?q=secret" });
    await expect(requireAdmin()).rejects.toMatchObject({ digest: expect.stringContaining("404") });
    req.headers = new Headers({ "x-memoria-path": "/espace/communautes/c-dll" });
    await expect(requireCommunityAccess("c-dll")).rejects.toMatchObject({ digest: expect.stringContaining("404") });
    const rows = await db.select().from(auditLog).orderBy(desc(auditLog.id)).limit(2);
    expect(rows.map((r) => [r.action, r.entityType, r.entityId])).toEqual([
      ["access.denied", "community", "c-dll"],
      ["access.denied", "page", "/espace/conventions"],
    ]);
    expect(rows[0].summary).toContain("/espace/communautes/c-dll");
    expect(rows[1].summary).toContain("/espace/conventions");
    expect(rows[1].summary).not.toContain("secret");
  });
});
