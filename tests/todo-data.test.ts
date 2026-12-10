import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});
// Le registre des conventions ne doit jamais être lu pour un responsable.
const listConventions = vi.fn(async () => []);
vi.mock("@/lib/conventions", () => ({ listConventions }));

import { db } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { listTodos } from "@/lib/todo-data";

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);

describe("listTodos selon le rôle", () => {
  it("un responsable ne reçoit que les tâches de sa communauté, sans convention", async () => {
    const u = { id: "u-responsable", name: "Kossi", email: "responsable@memoria.demo", role: "responsable" as const, communityId: "c-ljc", mustChangePassword: false };
    const items = await listTodos(u, new Date("2026-12-09T12:00:00Z"));
    expect(items.length).toBeGreaterThan(0);
    expect(items.some((i) => i.kind === "convention_expiree" || i.kind === "preavis" || i.kind === "notion_echec")).toBe(false);
    expect(listConventions).not.toHaveBeenCalled();
    const ids = items.filter((i) => i.href.startsWith("/espace/evenements/")).map((i) => i.href.split("/")[3].split("?")[0]);
    const { events } = await import("@/db/schema");
    const { inArray } = await import("drizzle-orm");
    const rows = await db.select({ c: events.communityId }).from(events).where(inArray(events.id, ids));
    expect(rows.every((r) => r.c === "c-ljc")).toBe(true);
  });

  it("un admin reçoit aussi les conventions", async () => {
    listConventions.mockResolvedValueOnce([
      { id: "cv-4", reference: "IFT-CONV-2024-007", communityName: "Makers du Golfe", state: "expiree", daysLeft: -162, deadline: "2026-05-01", endsOn: "2026-06-30" },
    ] as never);
    const u = { id: "u-admin", name: "Admin", email: "admin@memoria.demo", role: "admin" as const, communityId: null, mustChangePassword: false };
    const items = await listTodos(u, new Date("2026-12-09T12:00:00Z"));
    expect(items[0].kind).toBe("convention_expiree");
  });
});
