import { beforeAll, describe, expect, it } from "vitest";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import * as s from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { getSettingFrom } from "@/lib/settings";
import type { DB } from "@/lib/db";
import { createTestDb } from "./helpers/testdb";

let db: DB;

beforeAll(async () => {
  db = await createTestDb();
  await seedDemo(db);
}, 60_000);

describe("données de démonstration", () => {
  it("donne des présences QR à environ un tiers des événements réalisés", async () => {
    const [{ done }] = await db
      .select({ done: sql<number>`count(*)::int` })
      .from(s.events)
      .where(eq(s.events.status, "realise"));
    const [{ withCheckins }] = await db
      .select({ withCheckins: sql<number>`count(distinct ${s.eventCheckins.eventId})::int` })
      .from(s.eventCheckins);
    expect(withCheckins).toBeGreaterThanOrEqual(Math.floor(done / 4));
    expect(withCheckins).toBeLessThan(done);
  });

  it("autorise l'IA sur les conventions fictives de la démo", async () => {
    expect(await getSettingFrom(db, "ai.conventions_allowed")).toBe("true");
  });

  it("prévoit l'événement de la finale avec un QR stable", async () => {
    const [finale] = await db.select().from(s.events).where(eq(s.events.checkinToken, "demo-finale-ljc-2026"));
    expect(finale?.communityId).toBe("c-ljc");
    expect(finale?.startsAt.toISOString()).toBe("2026-12-19T08:00:00.000Z");
  });

  it("renseigne l'engagement annuel d'au moins 3 conventions", async () => {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(s.conventions)
      .where(and(isNotNull(s.conventions.commitmentEventsPerYear)));
    expect(n).toBeGreaterThanOrEqual(3);
  });

  it("ne force pas le changement de mot de passe des comptes de démo", async () => {
    const rows = await db.select({ m: s.user.mustChangePassword }).from(s.user);
    expect(rows.every((r) => r.m === false)).toBe(true);
  });
});
