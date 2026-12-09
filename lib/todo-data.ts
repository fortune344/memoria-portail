import "server-only";
import { and, asc, eq, inArray, lt, gte, type SQL } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { communities, events, referents } from "@/db/schema";
import type { CurrentUser } from "@/lib/authz";
import { cache } from "react";
import { conventionTodos, eventTodos, groupTodos, rankTodos, retentionTodos, type TodoItem } from "@/lib/todo";

const DAY = 86_400_000;

/**
 * Tâches de l'écran « Aujourd'hui » pour l'utilisateur.
 * Un responsable ne voit que sa communauté ; le registre des conventions n'est lu que pour un admin.
 */
export async function listTodos(u: CurrentUser, now = new Date()): Promise<TodoItem[]> {
  await ensureDb();
  const scope: SQL[] = [];
  if (u.role !== "admin") scope.push(eq(events.communityId, u.communityId ?? "∅"));

  const evts = await db
    .select({
      id: events.id,
      title: events.title,
      status: events.status,
      startsAt: events.startsAt,
      report: events.report,
      notionError: events.notionError,
    })
    .from(events)
    .where(and(...scope, inArray(events.status, ["planifie", "realise"]), lt(events.startsAt, now), gte(events.startsAt, new Date(now.getTime() - 365 * DAY))))
    .orderBy(asc(events.startsAt));

  const refs = await db
    .select({
      id: referents.id,
      fullName: referents.fullName,
      communityId: referents.communityId,
      communityName: communities.name,
      retentionUntil: referents.retentionUntil,
    })
    .from(referents)
    .innerJoin(communities, eq(referents.communityId, communities.id))
    .where(u.role === "admin" ? undefined : eq(referents.communityId, u.communityId ?? "∅"));

  const items: TodoItem[] = [
    // Échecs Notion : sujet d'administration, réservé aux admins.
    ...eventTodos(evts, now).filter((t) => u.role === "admin" || t.kind !== "notion_echec"),
    ...retentionTodos(refs, now),
  ];

  if (u.role === "admin") {
    const { listConventions } = await import("@/lib/conventions");
    items.push(...conventionTodos(await listConventions(), now));
  }
  return rankTodos(items);
}

/**
 * Tâches regroupées et classées, mémorisées pour la durée d'une requête :
 * le menu (badge) et la page « Aujourd'hui » lisent la même liste sans requête en double.
 * `getCurrentUser` étant lui-même mémorisé, l'objet utilisateur est identique d'un appel à l'autre.
 */
export const todosForRequest = cache(async (u: CurrentUser) => rankTodos(groupTodos(await listTodos(u))));
