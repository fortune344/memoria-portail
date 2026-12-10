import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

import { db } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { getStatsCompared } from "@/lib/data";
import { bilanContext, verifyNumbers } from "@/lib/bilan";

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);

describe("bilan sur les données de démo", () => {
  const periods: [string, string, string | undefined][] = [
    ["2026-01-01", "2026-12-09", undefined],
    ["2025-01-01", "2025-12-31", undefined],
    ["2026-10-01", "2026-12-09", "c-ljc"],
    ["2027-03-01", "2027-03-31", undefined], // période vide
  ];
  for (const [from, to, communityId] of periods) {
    it(`texte sans IA entièrement vérifiable (${from} → ${to}${communityId ? `, ${communityId}` : ""})`, async () => {
      const { cur, prev } = await getStatsCompared({ communityId, from: new Date(`${from}T00:00:00.000Z`), to: new Date(`${to}T23:59:59.999Z`) });
      const ctx = bilanContext(cur, prev, `du ${from} au ${to}`, "Communautés partenaires");
      const bad = verifyNumbers(ctx.markdown, ctx.known).filter((r) => !r.ok);
      expect(bad).toEqual([]);
      expect(ctx.markdown).toContain(`${cur.measuredShare} % des participants comptés sont mesurés par QR`);
    });
  }
});
