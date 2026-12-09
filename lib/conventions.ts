import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { conventions, conventionFiles, communities } from "@/db/schema";
import { conventionState } from "@/lib/convention-state";
import { requireAdmin } from "@/lib/authz";

/**
 * Registre des conventions — étanchéité totale.
 * Toute lecture/écriture passe par ce module, et chaque fonction exige le rôle Admin Institut
 * (le contrôle ne repose jamais sur l'interface seule).
 */

export { conventionState, STATE_LABEL, type ConventionState } from "@/lib/convention-state";

export async function listConventions() {
  await requireAdmin();
  await ensureDb();
  const rows = await db
    .select({ c: conventions, communityName: communities.name, communityColor: communities.color })
    .from(conventions)
    .innerJoin(communities, eq(conventions.communityId, communities.id))
    .orderBy(asc(conventions.endsOn));
  return rows.map((r) => ({ ...r.c, communityName: r.communityName, communityColor: r.communityColor, ...conventionState(r.c) }));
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
  return { ...r.c, communityName: r.communityName, communityColor: r.communityColor, files, ...conventionState(r.c) };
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
