import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

// Contrôle d'accès simulé : le responsable de démo ne gère que « c-ljc ».
const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";
const checked: string[] = [];
vi.mock("@/lib/authz", () => ({
  requireCommunityAccess: vi.fn(async (communityId: string) => {
    checked.push(communityId);
    if (communityId !== "c-ljc") throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND });
    return { id: "u-responsable", email: "responsable@memoria.demo", role: "responsable", communityId: "c-ljc" };
  }),
  audit: vi.fn(async () => {}),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => {
    throw Object.assign(new Error(`REDIRECT ${to}`), { digest: `NEXT_REDIRECT;${to}` });
  }),
  notFound: vi.fn(() => {
    throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND });
  }),
}));

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { events, referents } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { groupByMonth, filtersFromParams } from "@/lib/events-view";
import { listEventsPage } from "@/lib/data";
import { closeCheckin, deleteEvent, openCheckin, regenerateCheckinToken } from "@/lib/actions/events";
import { deleteReferent } from "@/lib/actions/communities";

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);

describe("groupByMonth", () => {
  it("regroupe par mois dans l'ordre d'entrée, avec un libellé français", () => {
    const rows = [
      { id: "a", startsAt: new Date("2026-12-19T08:00:00Z") },
      { id: "b", startsAt: new Date("2026-12-02T08:00:00Z") },
      { id: "c", startsAt: new Date("2026-11-28T08:00:00Z") },
    ];
    const g = groupByMonth(rows);
    expect(g.map((x) => x.month)).toEqual(["2026-12", "2026-11"]);
    expect(g[0].label).toBe("décembre 2026");
    expect(g[0].rows.map((r) => r.id)).toEqual(["a", "b"]);
    expect(g[1].label).toBe("novembre 2026");
  });
});

describe("filtersFromParams", () => {
  const resp = { role: "responsable", communityId: "c-ljc" };
  const admin = { role: "admin", communityId: null };

  it("un responsable reste dans sa communauté, même si l'URL en demande une autre", () => {
    expect(filtersFromParams({ communaute: "c-dll" }, resp).communityId).toBe("c-ljc");
    expect(filtersFromParams({ communaute: "c-dll" }, admin).communityId).toBe("c-dll");
    expect(filtersFromParams({}, { role: "responsable", communityId: null }).communityId).toBe("∅");
  });

  it("période du/au en jours entiers (heure de Lomé) ; valeurs invalides ignorées", () => {
    const f = filtersFromParams({ du: "2026-11-01", au: "2026-11-30", statut: "n-importe", type: "x" }, admin);
    expect(f.from?.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(f.to?.toISOString()).toBe("2026-11-30T23:59:59.999Z");
    expect(f.status).toBeUndefined();
    expect(f.type).toBeUndefined();
    expect(filtersFromParams({ du: "2026-02-31" }, admin).from).toBeUndefined();
  });

  it("« à faire » : compte rendu manquant ou à clôturer", () => {
    expect(filtersFromParams({ a_faire: "compte-rendu" }, admin).missingReport).toBe(true);
    expect(filtersFromParams({ a_faire: "cloturer" }, admin).toClose).toBe(true);
  });
});

describe("listEventsPage", () => {
  it("pagine par 30 et donne le total", async () => {
    const all = await db.select({ id: events.id }).from(events);
    const p1 = await listEventsPage({ page: 1, perPage: 30 });
    expect(p1.total).toBe(all.length);
    expect(p1.rows).toHaveLength(30);
    expect(p1.pages).toBe(Math.ceil(all.length / 30));
    const last = await listEventsPage({ page: p1.pages, perPage: 30 });
    expect(last.rows.length).toBe(all.length - 30 * (p1.pages - 1));
    expect(new Set([...p1.rows, ...last.rows].map((r) => r.id)).size).toBe(p1.rows.length + last.rows.length);
  });

  it("filtre « sans compte rendu » : réalisés sans texte", async () => {
    const p = await listEventsPage({ page: 1, perPage: 30, missingReport: true });
    expect(p.total).toBeGreaterThan(0);
    expect(p.rows.every((r) => r.status === "realise" && !(r.report ?? "").trim())).toBe(true);
  });

  it("filtre « à clôturer » : planifiés dont la date est passée", async () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const [past] = await db.select({ id: events.id }).from(events).where(eq(events.status, "realise")).limit(1);
    await db.update(events).set({ status: "planifie" }).where(eq(events.id, past.id));
    const p = await listEventsPage({ page: 1, perPage: 30, toClose: true, now });
    expect(p.rows.map((r) => r.id)).toContain(past.id);
    expect(p.rows.every((r) => r.status === "planifie" && new Date(r.startsAt) < now)).toBe(true);
    await db.update(events).set({ status: "realise" }).where(eq(events.id, past.id));
  });

  it("le total de participants suit la règle de comptage (plus grand de mesuré et déclaré, réalisés seulement)", async () => {
    const { listEvents } = await import("@/lib/data");
    const { eventCheckins } = await import("@/db/schema");
    const { and } = await import("drizzle-orm");
    // Un événement où le mesuré dépasse le déclaré : seul « le plus grand des deux » donne le bon total.
    const [ev] = await db.select().from(events).where(and(eq(events.communityId, "c-ljc"), eq(events.status, "realise"))).limit(1);
    await db.insert(eventCheckins).values(
      Array.from({ length: ev.participantsTotal + 25 }, (_, i) => ({ id: `t-extra-${i}`, eventId: ev.id, ageBand: "15_24", gender: "femme" })),
    );
    const all = await listEvents({ communityId: "c-ljc", limit: 5000 });
    const expected = all.filter((e) => e.status === "realise").reduce((a, e) => a + e.retained.total, 0);
    const p = await listEventsPage({ page: 1, perPage: 30, communityId: "c-ljc" });
    expect(p.participants).toBe(expected);
    expect(all.some((e) => e.retained.source === "mesure")).toBe(true);
  });

  it("une page au-delà de la dernière renvoie une liste vide, pas d'erreur", async () => {
    const p = await listEventsPage({ page: 999, perPage: 30 });
    expect(p.rows).toEqual([]);
  });
});

describe("ouverture de la présence (actions)", () => {
  const fd = (id: string) => {
    const f = new FormData();
    f.set("id", id);
    return f;
  };
  const row = async (id: string) => (await db.select().from(events).where(eq(events.id, id)).limit(1))[0];

  it("ouvrir crée le jeton s'il manque, ouvre maintenant et annule une fermeture", async () => {
    const [ev] = await db.select({ id: events.id }).from(events).where(eq(events.communityId, "c-ljc")).limit(1);
    await db.update(events).set({ checkinToken: null, checkinClosedAt: new Date("2026-01-01T00:00:00Z") }).where(eq(events.id, ev.id));
    await openCheckin(fd(ev.id));
    const r = await row(ev.id);
    expect(r.checkinToken).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(r.checkinOpenedAt).not.toBeNull();
    expect(r.checkinClosedAt).toBeNull();
  });

  it("ouvrir garde le jeton existant (le QR imprimé reste valable)", async () => {
    const before = (await row("e-finale")).checkinToken;
    await openCheckin(fd("e-finale"));
    expect((await row("e-finale")).checkinToken).toBe(before);
  });

  it("fermer pose la date de fermeture ; régénérer change le jeton", async () => {
    await closeCheckin(fd("e-finale"));
    expect((await row("e-finale")).checkinClosedAt).not.toBeNull();
    const before = (await row("e-finale")).checkinToken;
    await regenerateCheckinToken(fd("e-finale"));
    const after = (await row("e-finale")).checkinToken;
    expect(after).not.toBe(before);
    expect(after).toMatch(/^[A-Za-z0-9_-]{22}$/);
    await db.update(events).set({ checkinToken: before, checkinClosedAt: null }).where(eq(events.id, "e-finale"));
  });

  it("hors périmètre ou inconnu : refus, rien ne change", async () => {
    const [other] = await db.select({ id: events.id, t: events.checkinToken }).from(events).where(eq(events.communityId, "c-dll")).limit(1);
    await expect(regenerateCheckinToken(fd(other.id))).rejects.toMatchObject({ digest: NOT_FOUND });
    expect((await row(other.id)).checkinToken).toBe(other.t);
    await expect(openCheckin(fd("n-existe-pas"))).rejects.toMatchObject({ digest: NOT_FOUND });
  });
});

describe("ordre des contrôles d'accès", () => {
  it("deleteEvent : un identifiant inconnu donne la même réponse qu'un refus", async () => {
    const fd = new FormData();
    fd.set("id", "n-existe-pas");
    await expect(deleteEvent(fd)).rejects.toMatchObject({ digest: NOT_FOUND });
  });

  it("deleteEvent : hors périmètre, refus et rien n'est supprimé", async () => {
    const [other] = await db.select({ id: events.id }).from(events).where(eq(events.communityId, "c-dll")).limit(1);
    const fd = new FormData();
    fd.set("id", other.id);
    await expect(deleteEvent(fd)).rejects.toMatchObject({ digest: NOT_FOUND });
    const still = await db.select({ id: events.id }).from(events).where(eq(events.id, other.id));
    expect(still).toHaveLength(1);
  });

  it("deleteReferent : un identifiant inconnu donne la même réponse qu'un refus", async () => {
    const fd = new FormData();
    fd.set("id", "n-existe-pas");
    await expect(deleteReferent(fd)).rejects.toMatchObject({ digest: NOT_FOUND });
  });

  it("deleteReferent : hors périmètre, refus et rien n'est effacé", async () => {
    const [r] = await db.select({ id: referents.id }).from(referents).where(eq(referents.communityId, "c-dll")).limit(1);
    const fd = new FormData();
    fd.set("id", r.id);
    await expect(deleteReferent(fd)).rejects.toMatchObject({ digest: NOT_FOUND });
    expect(await db.select({ id: referents.id }).from(referents).where(eq(referents.id, r.id))).toHaveLength(1);
  });
});
