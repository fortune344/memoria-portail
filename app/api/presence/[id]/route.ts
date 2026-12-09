import { eq, sql } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { eventCheckins, events } from "@/db/schema";
import { apiGuard, json } from "@/lib/api";
import { audit, canManageCommunity } from "@/lib/authz";
import { eventCheckinState } from "@/lib/checkin";

/**
 * Compteur en direct de l'écran Jour J (interrogé toutes les 10 s).
 * Session obligatoire ; un événement inconnu et un événement hors périmètre reçoivent la même réponse (404).
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await apiGuard();
  if (u instanceof Response) return u;
  const { id } = await params;
  await ensureDb();
  const [scope] = await db.select({ communityId: events.communityId }).from(events).where(eq(events.id, id)).limit(1);
  if (!scope) return json({ error: "Événement introuvable" }, 404);
  if (!canManageCommunity(u, scope.communityId)) {
    await audit(u, "access.denied", { entityType: "event", entityId: id, summary: "Compteur de présence hors périmètre" });
    return json({ error: "Événement introuvable" }, 404);
  }
  const [[e], [{ n }]] = await Promise.all([
    db
      .select({ status: events.status, startsAt: events.startsAt, endsAt: events.endsAt, checkinOpenedAt: events.checkinOpenedAt, checkinClosedAt: events.checkinClosedAt })
      .from(events)
      .where(eq(events.id, id))
      .limit(1),
    db.select({ n: sql<number>`count(*)::int` }).from(eventCheckins).where(eq(eventCheckins.eventId, id)),
  ]);
  return json({ count: n, state: eventCheckinState(e) });
}
