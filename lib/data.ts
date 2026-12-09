import "server-only";
import { and, asc, desc, eq, gte, lte, sql, inArray, type SQL } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { communities, events, referents } from "@/db/schema";

/* ───────────── Communautés ───────────── */

export async function listCommunities(opts: { publicOnly?: boolean; ids?: string[] } = {}) {
  await ensureDb();
  const where: SQL[] = [];
  if (opts.publicOnly) where.push(eq(communities.isPublic, true), sql`${communities.status} <> 'archivee'`);
  if (opts.ids) where.push(inArray(communities.id, opts.ids.length ? opts.ids : ["∅"]));
  const rows = await db
    .select({
      c: communities,
      events: sql<number>`(select count(*)::int from ${events} e where e.community_id = "communities"."id" and e.status = 'realise')`,
      participants: sql<number>`(select coalesce(sum(e.participants_total),0)::int from ${events} e where e.community_id = "communities"."id" and e.status = 'realise')`,
      lastEvent: sql<string | null>`(select max(e.starts_at)::text from ${events} e where e.community_id = "communities"."id" and e.status = 'realise')`,
    })
    .from(communities)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(communities.name));
  return rows.map((r) => ({ ...r.c, eventsCount: r.events, participants: r.participants, lastEvent: r.lastEvent }));
}

export async function getCommunityBySlug(slug: string) {
  await ensureDb();
  const [c] = await db.select().from(communities).where(eq(communities.slug, slug)).limit(1);
  return c ?? null;
}

export async function getCommunity(id: string) {
  await ensureDb();
  const [c] = await db.select().from(communities).where(eq(communities.id, id)).limit(1);
  return c ?? null;
}

export async function listReferents(communityId: string) {
  await ensureDb();
  return db
    .select()
    .from(referents)
    .where(eq(referents.communityId, communityId))
    .orderBy(desc(referents.isPrimary), asc(referents.fullName));
}

/* ───────────── Événements ───────────── */

export type EventFilters = {
  communityId?: string;
  type?: string;
  status?: string;
  from?: Date;
  to?: Date;
  q?: string;
  publicOnly?: boolean;
  limit?: number;
  order?: "asc" | "desc";
};

export async function listEvents(f: EventFilters = {}) {
  await ensureDb();
  const where: SQL[] = [];
  if (f.communityId) where.push(eq(events.communityId, f.communityId));
  if (f.type) where.push(eq(events.type, f.type));
  if (f.status) where.push(eq(events.status, f.status));
  if (f.from) where.push(gte(events.startsAt, f.from));
  if (f.to) where.push(lte(events.startsAt, f.to));
  if (f.publicOnly) where.push(eq(events.isPublic, true), eq(communities.isPublic, true));
  if (f.q) {
    const q = `%${f.q.toLowerCase()}%`;
    where.push(sql`(lower(${events.title}) like ${q} or lower(coalesce(${events.report}, '')) like ${q} or lower(${events.summary}) like ${q})`);
  }
  const rows = await db
    .select({
      e: events,
      communityName: communities.name,
      communitySlug: communities.slug,
      communityColor: communities.color,
      communityAcronym: communities.acronym,
    })
    .from(events)
    .innerJoin(communities, eq(events.communityId, communities.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(f.order === "asc" ? asc(events.startsAt) : desc(events.startsAt))
    .limit(f.limit ?? 500);
  return rows.map((r) => ({
    ...r.e,
    communityName: r.communityName,
    communitySlug: r.communitySlug,
    communityColor: r.communityColor,
    communityAcronym: r.communityAcronym,
  }));
}
export type EventRow = Awaited<ReturnType<typeof listEvents>>[number];

export async function getEvent(id: string) {
  await ensureDb();
  const [r] = await db
    .select({ e: events, communityName: communities.name, communityColor: communities.color, communitySlug: communities.slug })
    .from(events)
    .innerJoin(communities, eq(events.communityId, communities.id))
    .where(eq(events.id, id))
    .limit(1);
  return r ? { ...r.e, communityName: r.communityName, communityColor: r.communityColor, communitySlug: r.communitySlug } : null;
}

/* ───────────── Indicateurs d'impact ───────────── */

export type Stats = Awaited<ReturnType<typeof getStats>>;

export async function getStats(opts: { communityId?: string; from?: Date; to?: Date; publicOnly?: boolean } = {}) {
  const list = await listEvents({
    communityId: opts.communityId,
    from: opts.from,
    to: opts.to,
    publicOnly: opts.publicOnly,
    order: "asc",
    limit: 5000,
  });
  const done = list.filter((e) => e.status === "realise");
  const sum = (k: "participantsTotal" | "participantsYouth" | "participantsWomen") =>
    done.reduce((a, e) => a + e[k], 0);
  const participants = sum("participantsTotal");
  const youth = sum("participantsYouth");
  const women = sum("participantsWomen");

  // Série mensuelle
  const byMonth = new Map<string, { month: string; events: number; participants: number; youth: number; women: number }>();
  const start = opts.from ?? (done[0]?.startsAt ? new Date(done[0].startsAt) : new Date());
  const end = opts.to ?? new Date();
  const cur = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cur <= end) {
    const k = cur.toISOString().slice(0, 7);
    byMonth.set(k, { month: k, events: 0, participants: 0, youth: 0, women: 0 });
    cur.setUTCMonth(cur.getUTCMonth() + 1);
  }
  for (const e of done) {
    const k = new Date(e.startsAt).toISOString().slice(0, 7);
    const m = byMonth.get(k) ?? { month: k, events: 0, participants: 0, youth: 0, women: 0 };
    m.events++;
    m.participants += e.participantsTotal;
    m.youth += e.participantsYouth;
    m.women += e.participantsWomen;
    byMonth.set(k, m);
  }

  const byType = new Map<string, { type: string; events: number; participants: number }>();
  for (const e of done) {
    const t = byType.get(e.type) ?? { type: e.type, events: 0, participants: 0 };
    t.events++;
    t.participants += e.participantsTotal;
    byType.set(e.type, t);
  }

  const byCommunity = new Map<
    string,
    { id: string; name: string; color: string; events: number; participants: number; youth: number; women: number }
  >();
  for (const e of done) {
    const c = byCommunity.get(e.communityId) ?? {
      id: e.communityId,
      name: e.communityName,
      color: e.communityColor,
      events: 0,
      participants: 0,
      youth: 0,
      women: 0,
    };
    c.events++;
    c.participants += e.participantsTotal;
    c.youth += e.participantsYouth;
    c.women += e.participantsWomen;
    byCommunity.set(e.communityId, c);
  }

  const withReport = done.filter((e) => e.report && e.report.trim().length > 0).length;

  return {
    eventsDone: done.length,
    eventsPlanned: list.filter((e) => e.status === "planifie").length,
    eventsCancelled: list.filter((e) => e.status === "annule").length,
    participants,
    youth,
    women,
    reportCoverage: done.length ? Math.round((withReport / done.length) * 100) : 0,
    missingReports: done.length - withReport,
    activeCommunities: new Set(done.map((e) => e.communityId)).size,
    months: [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)),
    types: [...byType.values()].sort((a, b) => b.participants - a.participants),
    communities: [...byCommunity.values()].sort((a, b) => b.participants - a.participants),
    events: list,
  };
}
