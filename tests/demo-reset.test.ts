import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});
const { audits } = vi.hoisted(() => ({ audits: [] as { action: string; summary?: string }[] }));
vi.mock("@/lib/authz", () => ({
  audit: vi.fn(async (_u: unknown, action: string, opts: { summary?: string } = {}) => {
    audits.push({ action, summary: opts.summary });
  }),
}));

import { count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { resetDemo, seedDemo } from "@/lib/seed";
import { setSettingIn, getSettingFrom } from "@/lib/settings";
import { GET } from "@/app/api/cron/reset-demo/route";

const n = async (t: typeof s.events | typeof s.user | typeof s.communities | typeof s.auditLog | typeof s.eventCheckins | typeof s.session) =>
  (await db.select({ n: count() }).from(t))[0].n;
const snapshot = async () => ({
  users: await n(s.user),
  communities: await n(s.communities),
  events: await n(s.events),
  checkins: await n(s.eventCheckins),
  audit: await n(s.auditLog),
});
let baseline: Awaited<ReturnType<typeof snapshot>>;

const call = (auth?: string) => GET(new Request("http://localhost/api/cron/reset-demo", { headers: auth ? { authorization: auth } : {} }));

/** Ce qu'un visiteur de la démo peut laisser derrière lui. */
async function dirty() {
  await db.insert(s.events).values({ id: "e-visiteur", communityId: "c-ljc", title: "Ajout d'un visiteur", startsAt: new Date() });
  await db.update(s.communities).set({ name: "Renommée par un visiteur" }).where(eq(s.communities.id, "c-ljc"));
  await db.update(s.user).set({ active: false }).where(eq(s.user.email, "techsoeurs@memoria.demo"));
  await db.insert(s.session).values({ id: "s-v", token: "t-v", userId: "u-admin", expiresAt: new Date(Date.now() + 3600e3) });
  await setSettingIn(db, "notion.events_ds", "ds-visiteur");
}

beforeAll(async () => {
  await seedDemo(db);
  baseline = await snapshot();
}, 60_000);
beforeEach(() => {
  audits.length = 0;
  vi.stubEnv("CRON_SECRET", "secret-de-test-0123456789");
  vi.stubEnv("SEED_DEMO", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("resetDemo", () => {
  it("efface tout ce qu'un visiteur a changé et recharge la démonstration à l'identique", async () => {
    await dirty();
    await resetDemo(db);
    expect(await snapshot()).toEqual(baseline);
    expect(await db.select().from(s.events).where(eq(s.events.id, "e-visiteur"))).toHaveLength(0);
    expect((await db.select().from(s.communities).where(eq(s.communities.id, "c-ljc")))[0].name).not.toBe("Renommée par un visiteur");
    expect((await db.select().from(s.user).where(eq(s.user.email, "techsoeurs@memoria.demo")))[0].active).toBe(true);
    expect(await n(s.session)).toBe(0);
    expect(await getSettingFrom(db, "notion.events_ds")).toBeNull();
  }, 60_000);
});

describe("journal de démonstration", () => {
  it("inscrit les échecs de connexion comme la vraie connexion : e-mail en entityId, sans auteur", async () => {
    const failed = await db.select().from(s.auditLog).where(eq(s.auditLog.action, "auth.failed"));
    expect(failed.length).toBeGreaterThan(0);
    for (const r of failed) {
      expect(r.actorEmail).toBeNull();
      expect(r.entityId).toMatch(/@/);
      expect(r.summary).toBe(`Échec de connexion pour ${r.entityId}`);
    }
  });
});

describe("GET /api/cron/reset-demo", () => {
  it("refuse sans le secret du cron (401), sans rien effacer", async () => {
    await dirty();
    expect((await call()).status).toBe(401);
    expect((await call("Bearer mauvais")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    expect(await db.select().from(s.events).where(eq(s.events.id, "e-visiteur"))).toHaveLength(1);
  });

  it("refuse quand la démonstration est coupée (403)", async () => {
    vi.stubEnv("SEED_DEMO", "false");
    expect((await call("Bearer secret-de-test-0123456789")).status).toBe(403);
    expect(await db.select().from(s.events).where(eq(s.events.id, "e-visiteur"))).toHaveLength(1);
  });

  it("avec le bon secret, remet la démonstration à zéro et le journalise", async () => {
    const res = await call("Bearer secret-de-test-0123456789");
    expect(res.status).toBe(200);
    expect(await db.select().from(s.events).where(eq(s.events.id, "e-visiteur"))).toHaveLength(0);
    expect(audits.map((a) => a.action)).toEqual(["demo.reset"]);
  }, 60_000);
});
