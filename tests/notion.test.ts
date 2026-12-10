import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

type U = { id: string; name: string; email: string; role: "admin" | "responsable"; communityId: string | null };
const ADMIN: U = { id: "u-admin", name: "Admin", email: "admin@memoria.demo", role: "admin", communityId: null };
const { afterQueue } = vi.hoisted(() => ({ afterQueue: [] as (() => unknown)[] }));
vi.mock("@/lib/authz", () => ({
  requireCommunityAccess: vi.fn(async () => ADMIN),
  requireAdmin: vi.fn(async () => ADMIN),
  audit: vi.fn(async () => {}),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (cb: () => unknown) => {
    afterQueue.push(cb);
  },
}));

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { communities, events } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { setSettingIn, getSettingFrom } from "@/lib/settings";
import { NOTION_VERSION, NotionError, notionFetch, prepareNotion, syncAll, syncEvent } from "@/lib/notion";
import { deleteEvent, updateEvent } from "@/lib/actions/events";
import { updateCommunity } from "@/lib/actions/communities";
import { prepareNotionAction, retryEventArchive, syncAllAction } from "@/lib/actions/notion";
import { requireAdmin } from "@/lib/authz";

type Call = { method: string; url: string; body: Record<string, unknown> | undefined; raw: string; headers: Record<string, string> };
const calls: Call[] = [];
const API = "https://api.notion.com/v1";

const ok = (j: unknown) => new Response(JSON.stringify(j), { status: 200, headers: { "Content-Type": "application/json" } });
const fail = (status: number, message: string, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ object: "error", status, code: "x", message }), { status, headers: { "Content-Type": "application/json", ...headers } });

/** Remplace fetch : chaque appel est noté ; le gestionnaire peut imposer une réponse, sinon une page est renvoyée. */
function stubNotion(handler: (c: Call) => Response | undefined = () => undefined) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const raw = typeof init.body === "string" ? init.body : "";
      const c: Call = {
        method: init.method ?? "GET",
        url: String(url),
        body: raw ? JSON.parse(raw) : undefined,
        raw,
        headers: Object.fromEntries(new Headers(init.headers).entries()),
      };
      calls.push(c);
      return handler(c) ?? ok({ object: "page", id: `p-${calls.length}`, url: `https://www.notion.so/p-${calls.length}` });
    }),
  );
}

const row = async (id: string) => (await db.select().from(events).where(eq(events.id, id)).limit(1))[0];

let done: { id: string; title: string; report: string | null; communityId: string };
let cancelled: { id: string };

beforeAll(async () => {
  await seedDemo(db);
  const all = await db.select().from(events);
  const d = all.find((e) => e.status === "realise" && (e.report ?? "").trim().length > 50);
  const c = all.find((e) => e.status === "annule");
  if (!d || !c) throw new Error("jeu de démonstration inattendu");
  done = d;
  cancelled = c;
}, 60_000);

beforeEach(async () => {
  calls.length = 0;
  afterQueue.length = 0;
  vi.stubEnv("NOTION_TOKEN", "ntn_test");
  vi.stubEnv("NOTION_PARENT_PAGE_ID", "parent-page");
  vi.stubEnv("PUBLIC_URL", "https://memoria.test");
  await setSettingIn(db, "notion.communities_ds", "ds-comm");
  await setSettingIn(db, "notion.events_ds", "ds-evt");
  await setSettingIn(db, "notion.bilans_page", "bilans-page");
  const all = await db.select({ id: communities.id }).from(communities);
  for (const c of all) await db.update(communities).set({ notionPageId: `np-${c.id}` }).where(eq(communities.id, c.id));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("notionFetch", () => {
  it("envoie la version 2026-12-01 et le jeton", async () => {
    stubNotion(() => ok({ object: "user", id: "bot" }));
    await notionFetch("GET", "/users/me");
    expect(NOTION_VERSION).toBe("2026-12-01");
    expect(calls[0].url).toBe(`${API}/users/me`);
    expect(calls[0].headers["notion-version"]).toBe("2026-12-01");
    expect(calls[0].headers.authorization).toBe("Bearer ntn_test");
  });

  it("réessaie après un 429 (Retry-After : 1 s), puis réussit", async () => {
    vi.useFakeTimers();
    let n = 0;
    stubNotion(() => (++n === 1 ? fail(429, "rate limited", { "Retry-After": "1" }) : ok({ id: "x" })));
    const p = notionFetch<{ id: string }>("GET", "/users/me");
    await vi.advanceTimersByTimeAsync(999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toEqual({ id: "x" });
    expect(calls).toHaveLength(2);
  });

  it("abandonne après 3 tentatives limitées (429)", async () => {
    vi.useFakeTimers();
    stubNotion(() => fail(429, "rate limited", { "Retry-After": "2" }));
    const p = notionFetch("GET", "/users/me");
    const settled = expect(p).rejects.toMatchObject({ status: 429 });
    await vi.advanceTimersByTimeAsync(10_000);
    await settled;
    expect(calls).toHaveLength(3);
  });

  it("un 401 lève NotionError « Jeton Notion invalide »", async () => {
    stubNotion(() => fail(401, "API token is invalid."));
    const err = (await notionFetch("GET", "/users/me").catch((e: unknown) => e)) as NotionError;
    expect(err).toBeInstanceOf(NotionError);
    expect(err.message).toBe("Jeton Notion invalide");
    expect(err.status).toBe(401);
  });
});

describe("syncEvent", () => {
  it("met à jour la page existante (PATCH), sans en créer une autre", async () => {
    await db.update(events).set({ notionPageId: "page-old", notionError: "ancienne erreur" }).where(eq(events.id, done.id));
    stubNotion();
    await syncEvent(done.id);
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
    expect(calls[0]).toMatchObject({ method: "PATCH", url: `${API}/pages/page-old` });
    const props = calls[0].body!.properties as Record<string, any>;
    expect(props.Nom.title[0].text.content).toBe(done.title);
    expect(props["Communauté"].relation).toEqual([{ id: `np-${done.communityId}` }]);
    expect(props["Lien Mémoria"].url).toBe(`https://memoria.test/espace/evenements/${done.id}`);
    const md = calls.find((c) => c.url === `${API}/pages/page-old/markdown`);
    expect(md?.method).toBe("PATCH");
    expect(md?.body).toMatchObject({ markdown_version: "v2", type: "replace_content" });
    expect((md?.body as any).replace_content.new_str).toContain(done.report!.trim().slice(0, 40));
    const r = await row(done.id);
    expect(r.notionPageId).toBe("page-old");
    expect(r.notionSyncedAt).not.toBeNull();
    expect(r.notionError).toBeNull();
  });

  it("si la page a disparu (404), la recrée et garde le nouvel identifiant", async () => {
    await db.update(events).set({ notionPageId: "page-gone" }).where(eq(events.id, done.id));
    stubNotion((c) => {
      if (c.method === "PATCH" && c.url === `${API}/pages/page-gone`) return fail(404, "Could not find page");
      if (c.method === "POST" && c.url === `${API}/pages`) return ok({ object: "page", id: "page-new", url: "https://www.notion.so/page-new" });
    });
    await syncEvent(done.id);
    expect(calls.map((c) => `${c.method} ${c.url.replace(API, "")}`)).toEqual([
      "PATCH /pages/page-gone",
      "POST /pages",
      "PATCH /pages/page-new/markdown",
    ]);
    expect(calls[1].body!.parent).toEqual({ type: "data_source_id", data_source_id: "ds-evt" });
    expect((await row(done.id)).notionPageId).toBe("page-new");
  });

  it("un événement annulé dont la page existe part à la corbeille (in_trash)", async () => {
    await db.update(events).set({ notionPageId: "page-cancel" }).where(eq(events.id, cancelled.id));
    stubNotion();
    await syncEvent(cancelled.id);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ method: "PATCH", url: `${API}/pages/page-cancel`, body: { in_trash: true } });
    expect((await row(cancelled.id)).notionPageId).toBeNull();
  });

  it("en cas d'échec, notionError reçoit le message", async () => {
    await db.update(events).set({ notionPageId: "page-old", notionError: null }).where(eq(events.id, done.id));
    stubNotion(() => fail(500, "Internal error"));
    await expect(syncEvent(done.id)).rejects.toBeInstanceOf(NotionError);
    expect((await row(done.id)).notionError).toMatch(/Notion/);
  });

  it("sans jeton Notion, n'envoie rien", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    stubNotion();
    await syncEvent(done.id);
    expect(calls).toHaveLength(0);
  });
});

describe("prepareNotion et syncAll", () => {
  it("crée les deux bases (relation par data_source_id) et la page Bilans, une seule fois", async () => {
    await setSettingIn(db, "notion.communities_ds", null);
    await setSettingIn(db, "notion.events_ds", null);
    await setSettingIn(db, "notion.bilans_page", null);
    let n = 0;
    stubNotion((c) => {
      if (c.url === `${API}/databases`) return ok({ object: "database", id: `db-${++n}`, data_sources: [{ id: `ds-new-${n}`, name: "x" }] });
    });
    await prepareNotion();
    const dbs = calls.filter((c) => c.url === `${API}/databases`);
    expect(dbs).toHaveLength(2);
    expect(dbs[0].body!.parent).toEqual({ type: "page_id", page_id: "parent-page" });
    const evtProps = (dbs[1].body!.initial_data_source as any).properties;
    expect(evtProps["Communauté"].relation).toMatchObject({ data_source_id: "ds-new-1" });
    expect(Object.keys(evtProps).sort()).toEqual(
      ["Communauté", "Date", "Femmes", "Format", "Jeunes", "Lien Mémoria", "Nom", "Participants", "Public", "Source des chiffres", "Statut"].sort(),
    );
    expect(await getSettingFrom(db, "notion.events_ds")).toBe("ds-new-2");
    expect(await getSettingFrom(db, "notion.bilans_page")).not.toBeNull();
    calls.length = 0;
    await prepareNotion();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("aucun corps de requête ne contient de donnée sensible (conventions, montants, e-mails, téléphones)", async () => {
    await db.update(communities).set({ notionPageId: null });
    stubNotion();
    const res = await syncAll();
    expect(res.errors).toBe(0);
    expect(res.communities).toBeGreaterThan(0);
    expect(res.events).toBeGreaterThan(0);
    const bodies = calls.map((c) => c.raw).join("\n");
    expect(bodies.length).toBeGreaterThan(1000);
    for (const bad of [/obligations/i, /amountFcfa/i, /email/i, /phone/i, /@/, /\+228/]) expect(bodies).not.toMatch(bad);
    expect(await getSettingFrom(db, "notion.last_sync")).not.toBeNull();
  });
});

describe("archivage automatique", () => {
  const editForm = (status: string) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({
      communityId: done.communityId,
      title: done.title,
      type: "atelier",
      date: "2026-03-14",
      time: "14:00",
      durationH: "3",
      venue: "Institut",
      status,
      summary: "",
      isPublic: "on",
    }))
      f.set(k, v);
    return f;
  };

  it("modifier un événement réalisé avec compte rendu met sa page Notion à jour après la réponse", async () => {
    await db.update(events).set({ notionPageId: "page-old" }).where(eq(events.id, done.id));
    stubNotion();
    await updateEvent(done.id, {}, editForm("realise")).catch(() => {}); // redirect
    expect(calls).toHaveLength(0);
    expect(afterQueue).toHaveLength(1);
    await afterQueue[0]();
    expect(calls[0]).toMatchObject({ method: "PATCH", url: `${API}/pages/page-old` });
  });

  it("modifier une communauté déjà dans Notion met sa page à jour après la réponse", async () => {
    stubNotion();
    const f = new FormData();
    for (const [k, v] of Object.entries({ name: "Lomé Jeunes Codeurs", themes: "web, data", quartier: "Bè", status: "active", isPublic: "on" })) f.set(k, v);
    await updateCommunity("c-ljc", {}, f).catch(() => {}); // redirect
    expect(afterQueue).toHaveLength(1);
    await afterQueue[0]();
    expect(calls[0]).toMatchObject({ method: "PATCH", url: `${API}/pages/np-c-ljc` });
    expect((calls[0].body!.properties as any)["Thèmes"].multi_select).toEqual([{ name: "web" }, { name: "data" }]);
  });

  it("supprimer un événement archivé envoie sa page à la corbeille", async () => {
    const id = "e-suppr-notion";
    await db.insert(events).values({ id, communityId: done.communityId, title: "À supprimer", startsAt: new Date("2026-02-01T10:00:00Z"), status: "realise", notionPageId: "page-del" });
    stubNotion();
    const f = new FormData();
    f.set("id", id);
    await deleteEvent(f).catch(() => {}); // redirect
    expect(calls).toEqual([expect.objectContaining({ method: "PATCH", url: `${API}/pages/page-del`, body: { in_trash: true } })]);
    expect(await row(id)).toBeUndefined();
  });
});

describe("actions de la page Intégrations", () => {
  it("« Tout synchroniser » annonce ce qui a été mis à jour", async () => {
    stubNotion();
    const state = await syncAllAction({}, new FormData());
    expect(state.error).toBeUndefined();
    expect(state.ok).toMatch(/^✓ \d+ communautés et \d+ événements à jour dans Notion\.$/);
  });

  it("un jeton refusé arrête la synchronisation avec un message clair", async () => {
    stubNotion(() => fail(401, "API token is invalid."));
    const state = await syncAllAction({}, new FormData());
    expect(state.error).toBe("Jeton Notion invalide");
    expect(calls).toHaveLength(1);
  });

  it("un non-admin ne peut ni préparer ni synchroniser", async () => {
    stubNotion();
    vi.mocked(requireAdmin).mockRejectedValueOnce(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(syncAllAction({}, new FormData())).rejects.toThrow("404");
    vi.mocked(requireAdmin).mockRejectedValueOnce(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(prepareNotionAction({}, new FormData())).rejects.toThrow("404");
    expect(calls).toHaveLength(0);
  });

  it("« Réessayer » depuis la fiche relance l'archivage et efface l'erreur", async () => {
    await db.update(events).set({ notionPageId: "page-old", notionError: "Notion 500 : Internal error" }).where(eq(events.id, done.id));
    stubNotion();
    const f = new FormData();
    f.set("id", done.id);
    await retryEventArchive(f);
    expect(calls[0]).toMatchObject({ method: "PATCH", url: `${API}/pages/page-old` });
    expect((await row(done.id)).notionError).toBeNull();
  });
});
