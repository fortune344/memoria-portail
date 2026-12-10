import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

// Session simulée : on choisit l'utilisateur courant test par test.
type U = { id: string; name: string; email: string; role: "admin" | "responsable"; communityId: string | null };
const ADMIN: U = { id: "u-admin", name: "Admin", email: "admin@memoria.demo", role: "admin", communityId: null };
const RESP: U = { id: "u-resp", name: "Resp", email: "responsable@memoria.demo", role: "responsable", communityId: "c-ljc" };
let current: U | null = null;
const audits: { action: string; summary?: string }[] = [];
const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";
vi.mock("@/lib/authz", () => ({
  getCurrentUser: vi.fn(async () => current),
  canManageCommunity: (u: U, id: string) => u.role === "admin" || u.communityId === id,
  requireAdmin: vi.fn(async () => {
    if (current?.role !== "admin") throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND });
    return current;
  }),
  audit: vi.fn(async (_u: unknown, action: string, opts: { summary?: string } = {}) => {
    audits.push({ action, summary: opts.summary });
  }),
}));

import { db } from "@/lib/db";
import { conventions } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { GET } from "@/app/api/conventions/[id]/agenda/route";

let conv: { id: string; reference: string };
const call = (id: string) => GET(new Request(`http://localhost/api/conventions/${id}/agenda`), { params: Promise.resolve({ id }) });

beforeAll(async () => {
  await seedDemo(db);
  [conv] = await db.select({ id: conventions.id, reference: conventions.reference }).from(conventions).limit(1);
}, 60_000);

beforeEach(() => {
  audits.length = 0;
});

describe("GET /api/conventions/[id]/agenda", () => {
  it("refuse sans session (401)", async () => {
    current = null;
    expect((await call(conv.id)).status).toBe(401);
  });

  it("refuse un responsable (403) et journalise le refus, sans rien servir", async () => {
    current = RESP;
    const res = await call(conv.id);
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain("VCALENDAR");
    expect(audits.map((a) => a.action)).toEqual(["access.denied"]);
  });

  it("répond 404 pour une convention inconnue", async () => {
    current = ADMIN;
    expect((await call("inconnue")).status).toBe(404);
  });

  it("sert le fichier .ics à un admin et journalise « convention.agenda »", async () => {
    current = ADMIN;
    const res = await call(conv.id);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toMatch(/^attachment; filename=".+\.ics"$/);
    const body = await res.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain(`SUMMARY:Préavis de la convention ${conv.reference}`);
    expect(body).not.toMatch(/FCFA/);
    expect(audits.map((a) => a.action)).toEqual(["convention.agenda"]);
  });
});
