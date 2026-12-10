import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { events } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { listCommunities, listEvents } from "@/lib/data";

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);

describe("listCommunities({ publicOnly })", () => {
  it("ne compte que les événements publics (nombre, participants, dernier événement)", async () => {
    // Un événement réalisé de Lomé JS Collective devient privé : il ne doit plus apparaître côté public.
    const [hidden] = await db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.communityId, "c-ljc"), eq(events.status, "realise")))
      .limit(1);
    await db.update(events).set({ isPublic: false }).where(eq(events.id, hidden.id));

    const pub = (await listCommunities({ publicOnly: true })).find((c) => c.id === "c-ljc")!;
    const done = await listEvents({ communityId: "c-ljc", status: "realise", publicOnly: true, limit: 1000, order: "desc" });
    expect(pub.eventsCount).toBe(done.length);
    expect(pub.participants).toBe(done.reduce((a, e) => a + e.retained.total, 0));
    expect(new Date(pub.lastEvent!).getTime()).toBe(new Date(done[0].startsAt).getTime());

    // Côté espace de gestion, tout compte.
    const all = (await listCommunities()).find((c) => c.id === "c-ljc")!;
    expect(all.eventsCount).toBe(done.length + 1);
  });
});
