import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

import { db } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { eventCheckins } from "@/db/schema";
import { getStats, getStatsCompared, listCommunities, listEvents } from "@/lib/data";

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);

describe("statistiques fondées sur les chiffres retenus", () => {
  it("chaque événement porte son chiffre retenu et sa source", async () => {
    const rows = await listEvents({ status: "realise", limit: 500 });
    const measured = rows.filter((e) => e.retained.measured > 0);
    expect(measured.length).toBeGreaterThan(0);
    for (const e of measured) expect(e.retained.total).toBeGreaterThanOrEqual(e.retained.measured);
  });

  it("les totaux et la part mesurée suivent les chiffres retenus", async () => {
    const st = await getStats();
    const rows = (await listEvents({ status: "realise", limit: 5000 }));
    const total = rows.reduce((a, e) => a + e.retained.total, 0);
    const measured = rows.reduce((a, e) => a + e.retained.measured, 0);
    expect(st.participants).toBe(total);
    expect(st.measured).toBe(measured);
    expect(st.measuredShare).toBe(Math.round((measured / total) * 100));
    expect(st.hours).toBeGreaterThan(0);
  });

  it("les participants d'une communauté suivent aussi les chiffres retenus", async () => {
    // Un événement où le QR a compté plus de monde que le chiffre déclaré.
    const [target] = await listEvents({ communityId: "c-ljc", status: "realise", limit: 1 });
    await db.insert(eventCheckins).values(
      Array.from({ length: target.participantsTotal + 7 }, (_, i) => ({
        id: `t-${i}`,
        eventId: target.id,
        ageBand: "15_24",
        gender: "femme",
      })),
    );
    const [ljc] = await listCommunities({ ids: ["c-ljc"] });
    const rows = await listEvents({ communityId: "c-ljc", status: "realise", limit: 5000 });
    expect(rows.find((e) => e.id === target.id)?.retained.source).toBe("mesure");
    expect(ljc.participants).toBe(rows.reduce((a, e) => a + e.retained.total, 0));
  });

  it("compare à la période précédente de même durée", async () => {
    const { cur, prev } = await getStatsCompared({ from: new Date("2026-07-01T00:00:00Z"), to: new Date("2026-12-31T23:59:59Z") });
    expect(cur.eventsDone).toBeGreaterThan(0);
    expect(prev.eventsDone).toBeGreaterThan(0);
    expect(prev.events.every((e) => new Date(e.startsAt) < new Date("2026-07-01T00:00:00Z"))).toBe(true);
  });
});
