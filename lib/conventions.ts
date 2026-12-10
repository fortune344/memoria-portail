import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { conventions, conventionFiles, communities, events } from "@/db/schema";
import { conventionState } from "@/lib/convention-state";
import { commitmentProgress } from "@/lib/convention-extras";
import { requireAdmin } from "@/lib/authz";
import { todayISO } from "@/lib/format";

/**
 * Registre des conventions — étanchéité totale.
 * Toute lecture/écriture passe par ce module, et chaque fonction exige le rôle Admin Institut
 * (le contrôle ne repose jamais sur l'interface seule).
 */

export { conventionState, conventionSummary, currentConvention, STATE_LABEL, type ConventionState } from "@/lib/convention-state";

/** Dates des événements réalisés, par communauté (pour suivre les engagements annuels). */
async function doneDatesByCommunity(communityIds: string[]) {
  const map = new Map<string, string[]>();
  if (communityIds.length === 0) return map;
  const rows = await db
    .select({ communityId: events.communityId, startsAt: events.startsAt })
    .from(events)
    .where(and(eq(events.status, "realise"), inArray(events.communityId, [...new Set(communityIds)])));
  for (const r of rows) {
    const list = map.get(r.communityId) ?? [];
    list.push(r.startsAt.toISOString());
    map.set(r.communityId, list);
  }
  return map;
}

export async function listConventions() {
  await requireAdmin();
  await ensureDb();
  const rows = await db
    .select({ c: conventions, communityName: communities.name, communityColor: communities.color })
    .from(conventions)
    .innerJoin(communities, eq(conventions.communityId, communities.id))
    .orderBy(asc(conventions.endsOn));
  const done = await doneDatesByCommunity(rows.map((r) => r.c.communityId));
  const today = todayISO();
  return rows.map((r) => ({
    ...r.c,
    communityName: r.communityName,
    communityColor: r.communityColor,
    ...conventionState(r.c, today),
    commitment: commitmentProgress(r.c, done.get(r.c.communityId) ?? [], today),
  }));
}
export type ConventionRow = Awaited<ReturnType<typeof listConventions>>[number];

export async function getConvention(id: string) {
  await requireAdmin();
  await ensureDb();
  const [r] = await db
    .select({ c: conventions, communityName: communities.name, communityColor: communities.color })
    .from(conventions)
    .innerJoin(communities, eq(conventions.communityId, communities.id))
    .where(eq(conventions.id, id))
    .limit(1);
  if (!r) return null;
  const files = await db
    .select({ id: conventionFiles.id, fileName: conventionFiles.fileName, mimeType: conventionFiles.mimeType, size: conventionFiles.size, createdAt: conventionFiles.createdAt })
    .from(conventionFiles)
    .where(eq(conventionFiles.conventionId, id));
  const done = await doneDatesByCommunity([r.c.communityId]);
  const today = todayISO();
  return {
    ...r.c,
    communityName: r.communityName,
    communityColor: r.communityColor,
    files,
    ...conventionState(r.c, today),
    commitment: commitmentProgress(r.c, done.get(r.c.communityId) ?? [], today),
  };
}

export async function getConventionFile(fileId: string) {
  await requireAdmin();
  await ensureDb();
  const [f] = await db.select().from(conventionFiles).where(eq(conventionFiles.id, fileId)).limit(1);
  return f ?? null;
}

/** Alertes d'échéance (tableau de bord admin). */
export async function conventionAlerts() {
  const list = await listConventions();
  return list.filter((c) => c.state === "a_renouveler" || c.state === "expiree");
}
