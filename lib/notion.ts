import "server-only";
import { and, asc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { communities, events } from "@/db/schema";
import { getSetting, setSetting } from "@/lib/settings";
import { checkinAggregates } from "@/lib/data";
import { retainedCounts, type Retained } from "@/lib/impact";
import { publicBaseUrl } from "@/lib/qr";
import { COMMUNITY_STATUS, EVENT_STATUS, EVENT_TYPES } from "@/lib/format";

/**
 * Archive Notion (facultative) — API officielle, version 2026-12-01.
 *
 * NOTION_TOKEN : jeton d'une intégration interne ; NOTION_PARENT_PAGE_ID : page partagée avec l'intégration.
 * « Préparer l'espace » y crée deux bases (Communautés, Événements reliés par une relation) et une page Bilans ;
 * leurs identifiants sont gardés dans la table settings.
 *
 * Ce qui part vers Notion est choisi champ par champ (requêtes à colonnes explicites) : jamais les conventions,
 * les montants, les référents ni leurs coordonnées, ni l'adresse de contact des communautés.
 */
export const NOTION_VERSION = "2026-12-01";
const API = "https://api.notion.com/v1";
const MAX_ATTEMPTS = 3;
const MAX_WAIT_S = 60;

export class NotionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "NotionError";
    this.status = status;
  }
}

const token = () => process.env.NOTION_TOKEN?.trim() ?? "";
const parentPage = () => process.env.NOTION_PARENT_PAGE_ID?.trim() ?? "";

function readable(status: number, message?: string): string {
  if (status === 401) return "Jeton Notion invalide";
  if (status === 403) return "Accès refusé par Notion : partagez la page parente avec l'intégration";
  if (status === 404) return "Introuvable dans Notion : la page a été supprimée ou n'est pas partagée avec l'intégration";
  if (status === 429) return "Notion limite le nombre de requêtes : réessayez dans une minute";
  return `Notion ${status} : ${message || "erreur du service"}`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Appel à l'API Notion. 429 : on attend Retry-After (60 s au plus), 3 tentatives en tout. */
export async function notionFetch<T>(method: "GET" | "POST" | "PATCH", path: string, body?: unknown): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${API}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token()}`,
          "Notion-Version": NOTION_VERSION,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new NotionError("Notion injoignable : vérifiez la connexion du serveur", 0);
    }
    if (res.ok) return (await res.json()) as T;
    if (res.status === 429 && attempt < MAX_ATTEMPTS) {
      const s = Number(res.headers.get("Retry-After"));
      await sleep(Math.min(Number.isFinite(s) && s > 0 ? s : 1, MAX_WAIT_S) * 1000);
      continue;
    }
    const j = (await res.json().catch(() => ({}))) as { message?: string };
    throw new NotionError(readable(res.status, j.message), res.status);
  }
}

/* ───────────── État et préparation ───────────── */

export async function notionStatus(): Promise<{ token: boolean; parent: boolean; prepared: boolean; lastSync: string | null }> {
  const [comm, evt, lastSync] = await Promise.all([
    getSetting("notion.communities_ds"),
    getSetting("notion.events_ds"),
    getSetting("notion.last_sync"),
  ]);
  return { token: Boolean(token()), parent: Boolean(parentPage()), prepared: Boolean(comm && evt), lastSync };
}

/** Identifiants des deux sources de données, ou null si Notion n'est pas branché et préparé. */
async function readyIds(): Promise<{ comm: string; evt: string } | null> {
  if (!token()) return null;
  const [comm, evt] = await Promise.all([getSetting("notion.communities_ds"), getSetting("notion.events_ds")]);
  return comm && evt ? { comm, evt } : null;
}

const text = (s: string) => [{ type: "text", text: { content: s.slice(0, 2000) } }];
const options = (names: string[]) => ({ options: names.map((name) => ({ name })) });

const COMMUNITY_SCHEMA = {
  Nom: { title: {} },
  Statut: { select: options(Object.values(COMMUNITY_STATUS)) },
  Thèmes: { multi_select: { options: [] } },
  Quartier: { rich_text: {} },
  "Lien public": { url: {} },
};

const eventSchema = (communitiesDs: string) => ({
  Nom: { title: {} },
  Date: { date: {} },
  Communauté: { relation: { data_source_id: communitiesDs, type: "single_property", single_property: {} } },
  Format: { select: options(Object.values(EVENT_TYPES)) },
  Statut: { select: options(Object.values(EVENT_STATUS)) },
  Participants: { number: { format: "number" } },
  Jeunes: { number: { format: "number" } },
  Femmes: { number: { format: "number" } },
  "Source des chiffres": { select: options(["Mesuré", "Déclaré"]) },
  Public: { checkbox: {} },
  "Lien Mémoria": { url: {} },
});

/** Crée une base et sa source de données initiale ; renvoie l'identifiant de la source. */
async function createDatabase(parent: string, title: string, properties: object): Promise<string> {
  type Db = { id: string; data_sources?: { id: string }[] };
  const d = await notionFetch<Db>("POST", "/databases", {
    parent: { type: "page_id", page_id: parent },
    title: text(title),
    initial_data_source: { properties },
  });
  const ds = d.data_sources?.[0]?.id ?? (await notionFetch<Db>("GET", `/databases/${d.id}`)).data_sources?.[0]?.id;
  if (!ds) throw new NotionError("Notion n'a pas renvoyé la source de données de la base créée", 0);
  return ds;
}

/** Crée ce qui manque (et seulement ce qui manque) : rappeler la fonction ne duplique rien. */
export async function prepareNotion(): Promise<void> {
  if (!token()) throw new NotionError("Jeton Notion manquant (NOTION_TOKEN)", 0);
  const parent = parentPage();
  if (!parent) throw new NotionError("Page Notion parente manquante (NOTION_PARENT_PAGE_ID)", 0);
  let comm = await getSetting("notion.communities_ds");
  if (!comm) {
    comm = await createDatabase(parent, "Communautés (Mémoria)", COMMUNITY_SCHEMA);
    await setSetting("notion.communities_ds", comm);
  }
  if (!(await getSetting("notion.events_ds"))) {
    await setSetting("notion.events_ds", await createDatabase(parent, "Événements (Mémoria)", eventSchema(comm)));
  }
  if (!(await getSetting("notion.bilans_page"))) {
    const p = await notionFetch<{ id: string }>("POST", "/pages", {
      parent: { type: "page_id", page_id: parent },
      properties: { title: { title: text("Bilans d'impact (Mémoria)") } },
    });
    await setSetting("notion.bilans_page", p.id);
  }
}

/* ───────────── Synchronisation ───────────── */

/** Une page supprimée ou mise à la corbeille côté Notion : on la recrée plutôt que d'échouer. */
const isGone = (e: unknown) => e instanceof NotionError && (e.status === 404 || (e.status === 400 && /archiv|trash/i.test(e.message)));

/** Met à jour la page si elle existe encore, sinon la crée (jamais deux pages pour une même fiche). */
async function upsertPage(pageId: string | null, dataSourceId: string, properties: object): Promise<string> {
  if (pageId) {
    try {
      await notionFetch("PATCH", `/pages/${pageId}`, { properties });
      return pageId;
    } catch (e) {
      if (!isGone(e)) throw e;
    }
  }
  const p = await notionFetch<{ id: string }>("POST", "/pages", { parent: { type: "data_source_id", data_source_id: dataSourceId }, properties });
  return p.id;
}

async function trash(pageId: string): Promise<void> {
  try {
    await notionFetch("PATCH", `/pages/${pageId}`, { in_trash: true });
  } catch (e) {
    if (!isGone(e)) throw e;
  }
}

const themesOf = (s: string) =>
  [...new Set(s.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 20).map((name) => ({ name: name.slice(0, 100) }));

export async function syncCommunity(id: string): Promise<void> {
  const ids = await readyIds();
  if (!ids) return;
  await ensureDb();
  const [c] = await db
    .select({
      id: communities.id,
      slug: communities.slug,
      name: communities.name,
      status: communities.status,
      themes: communities.themes,
      quartier: communities.quartier,
      isPublic: communities.isPublic,
      notionPageId: communities.notionPageId,
    })
    .from(communities)
    .where(eq(communities.id, id))
    .limit(1);
  if (!c) return;
  const pageId = await upsertPage(c.notionPageId, ids.comm, {
    Nom: { title: text(c.name) },
    Statut: { select: { name: COMMUNITY_STATUS[c.status] ?? c.status } },
    Thèmes: { multi_select: themesOf(c.themes) },
    Quartier: { rich_text: c.quartier ? text(c.quartier) : [] },
    "Lien public": { url: c.isPublic && c.status !== "archivee" ? `${publicBaseUrl()}/communautes/${c.slug}` : null },
  });
  await db.update(communities).set({ notionPageId: pageId, notionSyncedAt: new Date() }).where(eq(communities.id, id));
}

async function communityPage(communityId: string): Promise<string> {
  const read = async () =>
    (await db.select({ p: communities.notionPageId }).from(communities).where(eq(communities.id, communityId)).limit(1))[0]?.p ?? null;
  const existing = await read();
  if (existing) return existing;
  await syncCommunity(communityId);
  const created = await read();
  if (!created) throw new NotionError("Communauté introuvable dans Notion", 0);
  return created;
}

type EventForNotion = {
  id: string;
  title: string;
  type: string;
  startsAt: Date;
  endsAt: Date | null;
  status: string;
  isPublic: boolean;
  summary: string;
  report: string | null;
  reportByAi: boolean;
};

function eventProperties(e: EventForNotion, r: Retained, communityPageId: string) {
  return {
    Nom: { title: text(e.title) },
    Date: { date: { start: e.startsAt.toISOString(), end: e.endsAt ? e.endsAt.toISOString() : null } },
    Communauté: { relation: [{ id: communityPageId }] },
    Format: { select: { name: EVENT_TYPES[e.type] ?? EVENT_TYPES.autre } },
    Statut: { select: { name: EVENT_STATUS[e.status] ?? e.status } },
    Participants: { number: r.total },
    Jeunes: { number: r.youth },
    Femmes: { number: r.women },
    "Source des chiffres": { select: { name: r.source === "mesure" ? "Mesuré" : "Déclaré" } },
    Public: { checkbox: e.isPublic },
    "Lien Mémoria": { url: `${publicBaseUrl()}/espace/evenements/${e.id}` },
  };
}

function eventMarkdown(e: EventForNotion): string {
  const parts: string[] = [];
  if (e.summary.trim()) parts.push(e.summary.trim());
  parts.push(e.report?.trim() || "_Compte rendu à venir._");
  if (e.report?.trim() && e.reportByAi) parts.push("_Compte rendu rédigé avec l'aide de l'IA, relu par l'équipe._");
  return parts.join("\n\n");
}

/** Règle d'archivage : réalisé avec un compte rendu, ou déjà présent dans Notion (pour le tenir à jour). */
export function isArchivable(e: { status: string; report: string | null; notionPageId: string | null }): boolean {
  return (e.status === "realise" && Boolean(e.report?.trim())) || Boolean(e.notionPageId);
}

export async function syncEvent(id: string): Promise<void> {
  const ids = await readyIds();
  if (!ids) return;
  await ensureDb();
  const [e] = await db
    .select({
      id: events.id,
      communityId: events.communityId,
      title: events.title,
      type: events.type,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      status: events.status,
      isPublic: events.isPublic,
      summary: events.summary,
      report: events.report,
      reportByAi: events.reportByAi,
      participantsTotal: events.participantsTotal,
      participantsYouth: events.participantsYouth,
      participantsWomen: events.participantsWomen,
      notionPageId: events.notionPageId,
    })
    .from(events)
    .where(eq(events.id, id))
    .limit(1);
  if (!e) return;
  try {
    if (e.status === "annule") {
      if (!e.notionPageId) return;
      await trash(e.notionPageId);
      await db.update(events).set({ notionPageId: null, notionSyncedAt: new Date(), notionError: null }).where(eq(events.id, id));
      return;
    }
    const commPage = await communityPage(e.communityId);
    const retained = retainedCounts(e, (await checkinAggregates([e.id])).get(e.id));
    const pageId = await upsertPage(e.notionPageId, ids.evt, eventProperties(e, retained, commPage));
    // Identifiant gardé tout de suite : si la suite échoue, le prochain essai met à jour cette page au lieu d'en créer une autre.
    if (pageId !== e.notionPageId) await db.update(events).set({ notionPageId: pageId }).where(eq(events.id, id));
    await notionFetch("PATCH", `/pages/${pageId}/markdown`, {
      markdown_version: "v2",
      type: "replace_content",
      replace_content: { new_str: eventMarkdown(e) },
    });
    await db.update(events).set({ notionSyncedAt: new Date(), notionError: null }).where(eq(events.id, id));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur Notion";
    await db.update(events).set({ notionError: message.slice(0, 300) }).where(eq(events.id, id));
    throw err;
  }
}

/** Avant la suppression d'un événement : sa page part à la corbeille de Notion. Renvoie le message d'échec, ou null. */
export async function trashEventPage(pageId: string | null): Promise<string | null> {
  if (!pageId || !token()) return null;
  try {
    await trash(pageId);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "Erreur Notion";
  }
}

/** Tout synchroniser : les communautés, puis les événements archivables. S'arrête net si le jeton est refusé. */
export async function syncAll(): Promise<{ communities: number; events: number; errors: number }> {
  if (!(await readyIds())) throw new NotionError("Notion n'est pas prêt : préparez d'abord l'espace Notion", 0);
  await ensureDb();
  const out = { communities: 0, events: 0, errors: 0 };
  const run = async (fn: () => Promise<void>, key: "communities" | "events") => {
    try {
      await fn();
      out[key]++;
    } catch (e) {
      if (e instanceof NotionError && e.status === 401) throw e;
      out.errors++;
    }
  };
  for (const c of await db.select({ id: communities.id }).from(communities).orderBy(asc(communities.name))) {
    await run(() => syncCommunity(c.id), "communities");
  }
  const archivable = await db
    .select({ id: events.id })
    .from(events)
    .where(or(and(eq(events.status, "realise"), sql`coalesce(trim(${events.report}), '') <> ''`), isNotNull(events.notionPageId)))
    .orderBy(asc(events.startsAt));
  for (const e of archivable) await run(() => syncEvent(e.id), "events");
  await setSetting("notion.last_sync", new Date().toISOString());
  return out;
}

/** Bilan d'impact envoyé comme page sous « Bilans d'impact » (ou, à défaut, sous la page parente). */
export async function createBilanPage(title: string, markdown: string): Promise<{ url: string }> {
  if (!token()) throw new NotionError("Jeton Notion manquant (NOTION_TOKEN)", 0);
  const parent = (await getSetting("notion.bilans_page")) || parentPage();
  if (!parent) throw new NotionError("Page Notion parente manquante (NOTION_PARENT_PAGE_ID)", 0);
  const p = await notionFetch<{ id: string; url?: string }>("POST", "/pages", {
    parent: { type: "page_id", page_id: parent },
    properties: { title: { title: text(title) } },
    markdown_version: "v2",
    markdown,
  });
  return { url: p.url ?? `https://www.notion.so/${p.id.replace(/-/g, "")}` };
}
