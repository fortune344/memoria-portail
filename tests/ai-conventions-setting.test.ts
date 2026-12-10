import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

type U = { id: string; name: string; email: string; role: "admin" | "responsable"; communityId: string | null };
const ADMIN: U = { id: "u-admin", name: "Admin", email: "admin@memoria.demo", role: "admin", communityId: null };
const RESP: U = { id: "u-resp", name: "Resp", email: "responsable@memoria.demo", role: "responsable", communityId: "c-ljc" };
const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";
const { state, audits } = vi.hoisted(() => ({ state: { current: null as U | null }, audits: [] as { action: string; summary?: string }[] }));
vi.mock("@/lib/authz", () => ({
  getCurrentUser: vi.fn(async () => state.current),
  canManageCommunity: (u: U, id: string) => u.role === "admin" || u.communityId === id,
  requireAdmin: vi.fn(async () => {
    if (state.current?.role !== "admin") throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND });
    return state.current;
  }),
  audit: vi.fn(async (_u: unknown, action: string, opts: { summary?: string } = {}) => {
    audits.push({ action, summary: opts.summary });
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { db } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { getSettingFrom, setSettingIn } from "@/lib/settings";
import { conventionsAiAllowed } from "@/lib/ai";
import { setConventionsAi } from "@/lib/actions/settings";
import { POST } from "@/app/api/ia/convention/route";

const form = (allowed: string) => {
  const f = new FormData();
  f.set("allowed", allowed);
  return f;
};
const scan = () => {
  const f = new FormData();
  f.set("file", new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "convention.pdf", { type: "application/pdf" }));
  return POST(new Request("http://localhost/api/ia/convention", { method: "POST", body: f }));
};

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);
beforeEach(async () => {
  audits.length = 0;
  await setSettingIn(db, "ai.conventions_allowed", "true");
});

describe("setConventionsAi", () => {
  it("un admin désactive puis réactive la lecture des conventions par l'IA, et c'est journalisé", async () => {
    state.current = ADMIN;
    await setConventionsAi(form("false"));
    expect(await getSettingFrom(db, "ai.conventions_allowed")).toBe("false");
    expect(await conventionsAiAllowed()).toBe(false);
    await setConventionsAi(form("true"));
    expect(await conventionsAiAllowed()).toBe(true);
    expect(audits.map((a) => a.action)).toEqual(["settings.ai_conventions", "settings.ai_conventions"]);
  });

  it("un responsable ne peut pas changer le réglage", async () => {
    state.current = RESP;
    await expect(setConventionsAi(form("false"))).rejects.toThrow(NOT_FOUND);
    expect(await getSettingFrom(db, "ai.conventions_allowed")).toBe("true");
  });
});

describe("POST /api/ia/convention", () => {
  it("répond 409 quand la lecture par l'IA est désactivée", async () => {
    state.current = ADMIN;
    await setSettingIn(db, "ai.conventions_allowed", "false");
    const res = await scan();
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("Lecture par l'IA désactivée : saisissez la convention.");
  });

  it("refuse un responsable avant toute lecture (403)", async () => {
    state.current = RESP;
    expect((await scan()).status).toBe(403);
  });
});
