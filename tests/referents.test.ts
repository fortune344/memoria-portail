import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

// Contrôle d'accès simulé : le responsable de démo ne gère que « c-ljc ».
const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";
const { audits } = vi.hoisted(() => ({ audits: [] as { action: string; entityId?: string; summary?: string }[] }));
vi.mock("@/lib/authz", () => ({
  requireCommunityAccess: vi.fn(async (communityId: string) => {
    if (communityId !== "c-ljc") throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND });
    return { id: "u-responsable", email: "responsable@memoria.demo", role: "responsable", communityId: "c-ljc" };
  }),
  requireAdmin: vi.fn(),
  audit: vi.fn(async (_u: unknown, action: string, o: { entityId?: string; summary?: string } = {}) => {
    audits.push({ action, entityId: o.entityId, summary: o.summary });
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  notFound: vi.fn(() => {
    throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND });
  }),
}));

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { referents } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { retentionState } from "@/lib/todo";
import { renewReferentConsent } from "@/lib/actions/communities";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const ref = async (id: string) => (await db.select().from(referents).where(eq(referents.id, id)).limit(1))[0];

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);
beforeEach(() => {
  audits.length = 0;
});

describe("retentionState", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  it("échue quand la date est passée", () => {
    expect(retentionState("2026-12-09", now)).toBe("echue");
  });
  it("bientôt quand elle tombe dans les 30 jours (bornes comprises)", () => {
    expect(retentionState("2026-12-10", now)).toBe("bientot");
    expect(retentionState("2027-01-09", now)).toBe("bientot");
  });
  it("rien au-delà de 30 jours", () => {
    expect(retentionState("2027-01-10", now)).toBeNull();
  });
});

describe("référents de démonstration", () => {
  it("échéance = consentement + 2 ans ; la démo montre une conservation échue et une proche", async () => {
    const rows = await db.select().from(referents);
    for (const r of rows) {
      const until = new Date(r.consentGivenAt);
      until.setUTCFullYear(until.getUTCFullYear() + 2);
      expect(r.retentionUntil).toBe(until.toISOString().slice(0, 10));
    }
    const now = new Date();
    const echue = rows.filter((r) => retentionState(r.retentionUntil, now) === "echue");
    const bientot = rows.filter((r) => retentionState(r.retentionUntil, now) === "bientot");
    expect(echue.map((r) => r.communityId)).toEqual(["c-tst"]);
    expect(bientot.map((r) => r.communityId)).toEqual(["c-ljc"]);
  });
});

describe("renewReferentConsent", () => {
  const ljcRef = async () =>
    (await db.select({ id: referents.id }).from(referents).where(eq(referents.communityId, "c-ljc")).limit(1))[0].id;

  it("renouvelle la date, la source et repousse la conservation de 2 ans, puis journalise", async () => {
    const id = await ljcRef();
    await db.update(referents).set({ retentionUntil: "2026-12-01", consentSource: "ancien formulaire" }).where(eq(referents.id, id));
    const before = Date.now();
    const res = await renewReferentConsent({}, form({ id, consent: "on", consentSource: "nouveau formulaire signé le 10/12" }));
    const r = await ref(id);
    const expected = new Date();
    expected.setUTCFullYear(expected.getUTCFullYear() + 2);
    expect(r.consentSource).toBe("nouveau formulaire signé le 10/12");
    expect(r.consentGivenAt.getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(r.retentionUntil).toBe(expected.toISOString().slice(0, 10));
    expect(res.ok).toMatch(/^Conservation prolongée jusqu'au /);
    expect(audits).toEqual([expect.objectContaining({ action: "referent.renew", entityId: id })]);
    expect(audits[0].summary).toMatch(/nouveau consentement/);
  });

  it("sans la case de consentement, rien ne change", async () => {
    const id = await ljcRef();
    await db.update(referents).set({ retentionUntil: "2026-12-01" }).where(eq(referents.id, id));
    const res = await renewReferentConsent({}, form({ id, consentSource: "appel du 10/12" }));
    expect(res.error).toBe("Le nouveau consentement explicite du référent est obligatoire.");
    expect((await ref(id)).retentionUntil).toBe("2026-12-01");
    expect(audits).toEqual([]);
  });

  it("sans source du consentement, rien ne change", async () => {
    const id = await ljcRef();
    const res = await renewReferentConsent({}, form({ id, consent: "on", consentSource: " " }));
    expect(res.error).toBe("Précisez comment le consentement a été recueilli");
    expect(audits).toEqual([]);
  });

  it("hors périmètre ou inconnu : même refus, rien ne change", async () => {
    const [other] = await db.select().from(referents).where(eq(referents.communityId, "c-dll")).limit(1);
    await expect(renewReferentConsent({}, form({ id: other.id, consent: "on", consentSource: "formulaire" }))).rejects.toMatchObject({
      digest: NOT_FOUND,
    });
    expect((await ref(other.id)).retentionUntil).toBe(other.retentionUntil);
    await expect(renewReferentConsent({}, form({ id: "n-existe-pas", consent: "on", consentSource: "formulaire" }))).rejects.toMatchObject({
      digest: NOT_FOUND,
    });
  });
});
