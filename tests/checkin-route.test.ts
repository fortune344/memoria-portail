import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { eventCheckins, events } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { GET, POST } from "@/app/p/[token]/route";

const TOKEN = "demo-finale-ljc-2026";
const URL_ = `http://localhost/p/${TOKEN}`;
const ctx = (token = TOKEN) => ({ params: Promise.resolve({ token }) });
const count = async () => (await db.select({ id: eventCheckins.id }).from(eventCheckins).where(eq(eventCheckins.eventId, "e-finale"))).length;
const post = (body: string, cookie?: string) =>
  POST(
    new Request(URL_, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", ...(cookie ? { Cookie: cookie } : {}) },
      body,
    }),
    ctx(),
  );

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);

beforeEach(async () => {
  // Présence ouverte manuellement maintenant (comme sur scène le jour de la finale).
  await db.update(events).set({ checkinOpenedAt: new Date(), checkinClosedAt: null }).where(eq(events.id, "e-finale"));
});

describe("page de présence /p/[jeton]", () => {
  it("jeton inconnu : 404 et page « inconnu »", async () => {
    const res = await GET(new Request("http://localhost/p/nope"), ctx("nope"));
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("QR code n'est plus valide");
  });

  it("GET ouvert : le formulaire, sans JavaScript, sans cache, moins de 15 000 octets", async () => {
    const res = await GET(new Request(URL_), ctx());
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    const html = await res.text();
    expect(html).toContain('name="ageBand"');
    expect(html).toContain('name="gender"');
    expect(html).not.toContain("<script");
    expect(Buffer.byteLength(html)).toBeLessThan(15_000);
  });

  it("POST valide : une ligne, un cookie anti-doublon, la page « merci »", async () => {
    const before = await count();
    const res = await post("ageBand=15_24&gender=femme");
    expect(res.status).toBe(200);
    expect(await count()).toBe(before + 1);
    const cookie = res.headers.get("Set-Cookie") ?? "";
    expect(cookie).toMatch(/^mp_e-finale=1;/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=43200");
    expect(await res.text()).toContain("Merci, votre présence est comptée");
  });

  it("second POST avec le cookie : rien n'est inséré, page « deja »", async () => {
    const before = await count();
    const res = await post("ageBand=25_35&gender=homme", "mp_e-finale=1");
    expect(await count()).toBe(before);
    expect(await res.text()).toContain("déjà été comptée");
  });

  it("valeur hors liste : 400, rien n'est inséré", async () => {
    const before = await count();
    const res = await post("ageBand=15_24&gender=autre");
    expect(res.status).toBe(400);
    expect(await count()).toBe(before);
    expect(await res.text()).toContain('name="gender"');
  });

  it("événement annulé : présence fermée même ouverte manuellement", async () => {
    await db.update(events).set({ status: "annule" }).where(eq(events.id, "e-finale"));
    const before = await count();
    const res = await post("ageBand=15_24&gender=femme");
    await db.update(events).set({ status: "planifie" }).where(eq(events.id, "e-finale"));
    expect(await count()).toBe(before);
    expect(await res.text()).toContain("La présence est fermée");
  });

  it("présence fermée : page « fermee », rien n'est inséré", async () => {
    await db.update(events).set({ checkinClosedAt: new Date() }).where(eq(events.id, "e-finale"));
    const before = await count();
    const res = await post("ageBand=15_24&gender=femme");
    expect(await count()).toBe(before);
    expect(await res.text()).toContain("La présence est fermée");
    const get = await GET(new Request(URL_), ctx());
    expect(await get.text()).toContain("La présence est fermée");
  });
});
