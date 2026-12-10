import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";
import { safeNext } from "@/lib/redirects";
import { db, ensureDb } from "@/lib/db";
import { user as userTable, auditLog, events } from "@/db/schema";

import { canAccessConventions, canManageCommunity as canManage, maskIp, type Role } from "@/lib/permissions";
export type { Role };
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  communityId: string | null;
  /** Mot de passe provisoire (compte créé ou réinitialisé par l'Institut) : à changer avant tout. */
  mustChangePassword: boolean;
};

/** Utilisateur connecté (relu en base à chaque requête : un compte désactivé perd l'accès immédiatement). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await ensureDb();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const [u] = await db.select().from(userTable).where(eq(userTable.id, session.user.id)).limit(1);
  if (!u || !u.active) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role === "admin" ? "admin" : "responsable",
    communityId: u.communityId,
    mustChangePassword: u.mustChangePassword,
  };
});

/**
 * Sans utilisateur valide : retour à la connexion, avec la page demandée (en-tête x-memoria-path posé par proxy.ts).
 * Un cookie de session présent mais refusé (expiré, révoqué, compte désactivé) donne « Votre session a expiré ».
 */
export async function requireUser(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  const h = await headers();
  if (u) {
    // Mot de passe provisoire : seule la page « Mon compte » est ouverte (vaut aussi pour la navigation côté client).
    if (u.mustChangePassword && !/^\/espace\/compte(?:[?#]|$)/.test(h.get("x-memoria-path") ?? "")) redirect("/espace/compte?premiere=1");
    return u;
  }
  const suite = safeNext(h.get("x-memoria-path"));
  const qs = new URLSearchParams();
  if (getSessionCookie(h)) qs.set("raison", "expiree");
  if (suite !== "/espace") qs.set("suite", suite);
  const s = qs.toString();
  redirect(`/connexion${s ? `?${s}` : ""}`);
}

/**
 * Garde Admin Institut. Utilisée dans CHAQUE fonction d'accès aux conventions,
 * en plus du contrôle de route : défense en profondeur.
 * Un non-admin reçoit une 404 (on ne révèle même pas l'existence de la ressource).
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireUser();
  if (!canAccessConventions(u)) {
    const page = await requestedPage();
    await auditDenied(u.id, u.email, u.role, page ? "page" : null, page, `Tentative d'accès à une zone réservée aux admins${page ? ` : ${page}` : ""}`);
    notFound();
  }
  return u;
}

/**
 * Un seul refus par requête : le layout et la page vérifient tous deux (défense en profondeur) et sont rendus
 * dans la même requête. cache() de React mémorise pour la durée d'une requête de rendu serveur ; ailleurs
 * (Server Actions, routes API), chaque appel écrit sa ligne.
 */
const auditDenied = cache(
  async (id: string, email: string, role: CurrentUser["role"], entityType: string | null, entityId: string | null, summary: string) =>
    audit({ id, email, role }, "access.denied", { entityType: entityType ?? undefined, entityId, summary }),
);

/** Page demandée (posée par proxy.ts), sans les paramètres : le journal dit où, pas ce qui a été cherché. */
async function requestedPage(): Promise<string | null> {
  try {
    const p = (await headers()).get("x-memoria-path");
    return p ? p.split(/[?#]/)[0] : null;
  } catch {
    return null;
  }
}

/** Un responsable n'agit que sur SA communauté. */
export function canManageCommunity(u: CurrentUser, communityId: string) {
  return canManage(u, communityId);
}

export async function requireCommunityAccess(communityId: string): Promise<CurrentUser> {
  const u = await requireUser();
  if (!canManageCommunity(u, communityId)) {
    const page = await requestedPage();
    await auditDenied(u.id, u.email, u.role, "community", communityId, `Accès hors périmètre refusé${page ? ` : ${page}` : ""}`);
    notFound();
  }
  return u;
}

/**
 * Pages d'un événement : seule la communauté est lue, puis le périmètre est vérifié,
 * avant toute lecture complète. Inconnu et hors périmètre donnent la même réponse (404).
 */
export async function requireEventAccess(eventId: string): Promise<CurrentUser> {
  await ensureDb();
  const [scope] = await db.select({ communityId: events.communityId }).from(events).where(eq(events.id, eventId)).limit(1);
  if (!scope) notFound();
  return requireCommunityAccess(scope.communityId);
}

/** Journal des actions sensibles (append-only). */
export async function audit(
  u: Pick<CurrentUser, "id" | "email" | "role"> | null,
  action: string,
  opts: { entityType?: string; entityId?: string | null; summary?: string } = {},
) {
  let ip: string | null = null;
  try {
    const h = await headers();
    ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip");
  } catch {
    /* hors requête */
  }
  await db.insert(auditLog).values({
    actorId: u?.id ?? null,
    actorEmail: u?.email ?? null,
    actorRole: u?.role ?? null,
    action,
    entityType: opts.entityType ?? null,
    entityId: opts.entityId ?? null,
    summary: opts.summary ?? "",
    ip: maskIp(ip),
  });
}
