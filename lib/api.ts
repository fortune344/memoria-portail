import "server-only";
import { getCurrentUser, canManageCommunity, audit, type CurrentUser } from "@/lib/authz";

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

/** Contrôle d'accès des routes API : 401 sans session, 403 hors rôle / hors périmètre. */
export async function apiGuard(opts: { admin?: boolean; communityId?: string } = {}): Promise<CurrentUser | Response> {
  const u = await getCurrentUser();
  if (!u) return json({ error: "Non authentifié" }, 401);
  if (opts.admin && u.role !== "admin") {
    await audit(u, "access.denied", { summary: "Route API réservée aux admins" });
    return json({ error: "Accès réservé à l'Institut" }, 403);
  }
  if (opts.communityId && !canManageCommunity(u, opts.communityId)) {
    await audit(u, "access.denied", { entityType: "community", entityId: opts.communityId, summary: "Route API hors périmètre" });
    return json({ error: "Hors de votre périmètre" }, 403);
  }
  return u;
}
