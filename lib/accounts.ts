import "server-only";
import { and, asc, eq, max } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { auditLog, communities, user } from "@/db/schema";
import { isProtectedDemoAccount } from "@/lib/demo";

/**
 * Comptes pour l'écran « Comptes » : communauté, dernière connexion réussie (lue dans le journal,
 * action auth.login) et protection des comptes de démonstration. Admins d'abord, puis par nom.
 */
export async function listAccounts() {
  await ensureDb();
  const logins = db
    .select({ userId: auditLog.entityId, at: max(auditLog.at).as("last_at") })
    .from(auditLog)
    .where(and(eq(auditLog.action, "auth.login"), eq(auditLog.entityType, "user")))
    .groupBy(auditLog.entityId)
    .as("logins");
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
      communityName: communities.name,
      communityColor: communities.color,
      lastLogin: logins.at,
    })
    .from(user)
    .leftJoin(communities, eq(communities.id, user.communityId))
    .leftJoin(logins, eq(logins.userId, user.id))
    .orderBy(asc(user.role), asc(user.name));
  return rows.map((r) => ({
    ...r,
    lastLogin: r.lastLogin ? new Date(r.lastLogin) : null,
    protectedDemo: isProtectedDemoAccount(r.email),
  }));
}
export type AccountRow = Awaited<ReturnType<typeof listAccounts>>[number];
