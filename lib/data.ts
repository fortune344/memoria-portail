import "server-only";
import { and, asc, desc, eq, gte, lt, lte, sql, inArray, type SQL } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { communities, eventCheckins, events, referents } from "@/db/schema";
import { previousPeriod, retainedCounts, trainingHours, type CheckinAgg } from "@/lib/impact";

/* ───────────── Communautés ───────────── */

export async function listCommunities(opts: { publicOnly?: boolean; ids?: string[] } = {}) {
  await ensureDb();
  const where: SQL[] = [];
  if (opts.publicOnly) where.push(eq(communities.isPublic, true), sql`${communities.status} <> 'archivee'`);
  if (opts.ids) where.push(inArray(communities.id, opts.ids.length ? opts.ids : ["∅"]));
  // Côté public, seuls les événements publics comptent : un événement privé ne doit pas se deviner dans les totaux.
  const pub = opts.publicOnly ? sql` and e.is_public = true` : sql``;
  const rows = await db
    .select({
      c: communities,
      events: sql<number>`(select count(*)::int from ${events} e where e.community_id = "communities"."id" and e.status = 'realise'${pub})`,
      lastEvent: sql<string | null>`(select max(e.starts_at)::text from ${events} e where e.community_id = "communities"."id" and e.status = 'realise'${pub})`,
    })
    .from(communities)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(communities.name));
  // Participants : même règle que partout ailleurs (chiffre retenu entre mesuré et déclaré).
  const done = await listEvents({ status: "realise", publicOnly: opts.publicOnly, limit: 10000 });
  const byCommunity = new Map<string, number>();
  for (const e of done) byCommunity.set(e.communityId, (byCommunity.get(e.communityId) ?? 0) + e.retained.total);
  return rows.map((r) => ({ ...r.c, eventsCount: r.events, participants: byCommunity.get(r.c.id) ?? 0, lastEvent: r.lastEvent }));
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
  offset?: number;
  order?: "asc" | "desc";
  /** Réalisés sans compte rendu. */
  missingReport?: boolean;
  /** Planifiés dont la date est passée (à clôturer). */
  toClose?: boolean;
  now?: Date;
};

function eventWhere(f: EventFilters): SQL[] {
  const where: SQL[] = [];
  if (f.communityId) where.push(eq(events.communityId, f.communityId));
  if (f.type) where.push(eq(events.type, f.type));
  if (f.status) where.push(eq(events.status, f.status));
  if (f.from) where.push(gte(events.startsAt, f.from));
  if (f.to) where.push(lte(events.startsAt, f.to));
  if (f.publicOnly) where.push(eq(events.isPublic, true), eq(communities.isPublic, true));
  if (f.missingReport) where.push(eq(events.status, "realise"), sql`coalesce(trim(${events.report}), '') = ''`);
  if (f.toClose) where.push(eq(events.status, "planifie"), lt(events.startsAt, f.now ?? new Date()));
  if (f.q) {
    const q = `%${f.q.toLowerCase()}%`;
    where.push(sql`(lower(${events.title}) like ${q} or lower(coalesce(${events.report}, '')) like ${q} or lower(${events.summary}) like ${q})`);
  }
  return where;
}

/**
 * Une page de la liste des événements, avec le total pour la pagination et le nombre de participants
 * de toute la sélection (réalisés seulement, règle « le plus grand de mesuré et déclaré »).
 */
export async function listEventsPage(f: EventFilters & { page: number; perPage: number }) {
  await ensureDb();
  const where = eventWhere(f);
  const measured = db
    .select({ eventId: eventCheckins.eventId, n: sql<number>`count(*)::int`.as("n") })
    .from(eventCheckins)
    .groupBy(eventCheckins.eventId)
    .as("measured");
  const [agg] = await db
    .select({
      n: sql<number>`count(*)::int`,
      participants: sql<number>`coalesce(sum(case when ${events.status} = 'realise' then greatest(${events.participantsTotal}, coalesce(${measured.n}, 0)) else 0 end), 0)::int`,
    })
    .from(events)
    .innerJoin(communities, eq(events.communityId, communities.id))
    .leftJoin(measured, eq(measured.eventId, events.id))
    .where(where.length ? and(...where) : undefined);
  const page = Math.max(1, Math.floor(f.page) || 1);
  const rows = await listEvents({ ...f, limit: f.perPage, offset: (page - 1) * f.perPage });
  return { rows, total: agg.n, participants: agg.participants, pages: Math.max(1, Math.ceil(agg.n / f.perPage)), page };
}

export async function listEvents(f: EventFilters = {}) {
  await ensureDb();
  const where = eventWhere(f);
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
    .orderBy(f.order === "asc" ? asc(events.startsAt) : desc(events.startsAt), asc(events.id))
    .limit(f.limit ?? 500)
    .offset(f.offset ?? 0);
  const aggs = await checkinAggregates(rows.map((r) => r.e.id));
  return rows.map((r) => {
    const retained = retainedCounts(r.e, aggs.get(r.e.id));
    return {
      ...r.e,
      communityName: r.communityName,
      communitySlug: r.communitySlug,
      communityColor: r.communityColor,
      communityAcronym: r.communityAcronym,
      retained,
      hours: trainingHours(retained.total, new Date(r.e.startsAt), r.e.endsAt ? new Date(r.e.endsAt) : null),
    };
  });
}

/** Présences QR agrégées par événement (jeunes = 15–24 + 25–35 ans ; femmes = « femme »). */
export async function checkinAggregates(eventIds: string[]): Promise<Map<string, CheckinAgg>> {
  const out = new Map<string, CheckinAgg>();
  if (!eventIds.length) return out;
  const rows = await db
    .select({
      eventId: eventCheckins.eventId,
      total: sql<number>`count(*)::int`,
      youth: sql<number>`count(*) filter (where ${eventCheckins.ageBand} in ('15_24','25_35'))::int`,
      women: sql<number>`count(*) filter (where ${eventCheckins.gender} = 'femme')::int`,
    })
    .from(eventCheckins)
    .where(inArray(eventCheckins.eventId, eventIds))
    .groupBy(eventCheckins.eventId);
  for (const r of rows) out.set(r.eventId, { total: r.total, youth: r.youth, women: r.women });
  return out;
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
  if (!r) return null;
  const agg = (await checkinAggregates([r.e.id])).get(r.e.id);
  const retained = retainedCounts(r.e, agg);
  return {
    ...r.e,
    communityName: r.communityName,
    communityColor: r.communityColor,
    communitySlug: r.communitySlug,
    checkins: agg ?? { total: 0, youth: 0, women: 0 },
    retained,
    hours: trainingHours(retained.total, new Date(r.e.startsAt), r.e.endsAt ? new Date(r.e.endsAt) : null),
  };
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
  const sum = (k: "total" | "youth" | "women" | "measured") => done.reduce((a, e) => a + e.retained[k], 0);
  const participants = sum("total");
  const youth = sum("youth");
  const women = sum("women");
  const measured = sum("measured");
  const hours = done.reduce((a, e) => a + e.hours, 0);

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
    m.participants += e.retained.total;
    m.youth += e.retained.youth;
    m.women += e.retained.women;
    byMonth.set(k, m);
  }

  const byType = new Map<string, { type: string; events: number; participants: number }>();
  for (const e of done) {
    const t = byType.get(e.type) ?? { type: e.type, events: 0, participants: 0 };
    t.events++;
    t.participants += e.retained.total;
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
    c.participants += e.retained.total;
    c.youth += e.retained.youth;
    c.women += e.retained.women;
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
    measured,
    measuredShare: participants ? Math.round((measured / participants) * 100) : 0,
    hours,
    reportCoverage: done.length ? Math.round((withReport / done.length) * 100) : 0,
    missingReports: done.length - withReport,
    activeCommunities: new Set(done.map((e) => e.communityId)).size,
    months: [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)),
    types: [...byType.values()].sort((a, b) => b.participants - a.participants),
    communities: [...byCommunity.values()].sort((a, b) => b.participants - a.participants),
    events: list,
  };
}

/** Statistiques de la période et de la période précédente de même durée. */
export async function getStatsCompared(opts: { communityId?: string; from: Date; to: Date; publicOnly?: boolean }) {
  const p = previousPeriod(opts.from, opts.to);
  const [cur, prev] = await Promise.all([getStats(opts), getStats({ ...opts, from: p.from, to: p.to })]);
  return { cur, prev };
}
