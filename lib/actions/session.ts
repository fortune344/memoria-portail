"use server";
import { and, count, eq, gte } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { db, ensureDb } from "@/lib/db";
import { auditLog, user } from "@/db/schema";
import { audit, getCurrentUser } from "@/lib/authz";
import { LOGIN_REASONS, safeNext } from "@/lib/redirects";
import { DEMO_PROTECTED, isProtectedDemoAccount } from "@/lib/demo";
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS } from "@/lib/login-limits";

export type LoginState = { error?: string; email?: string };

/**
 * Limite des essais : la limite de Better Auth ne vaut que pour ses routes HTTP, et la connexion passe
 * par auth.api, qui y échappe. On compte donc les échecs inscrits au journal pour cet e-mail.
 */

async function tooManyFailures(email: string): Promise<boolean> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(auditLog)
    .where(
      and(
        eq(auditLog.action, "auth.failed"),
        eq(auditLog.entityId, email),
        gte(auditLog.at, new Date(Date.now() - LOGIN_WINDOW_MS)),
      ),
    );
  return n >= LOGIN_MAX_FAILURES;
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  await ensureDb();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(String(form.get("suite") ?? ""));
  if (!email || !password) return { error: "Renseignez votre e-mail et votre mot de passe.", email };
  // Les comptes de démonstration (mots de passe affichés sur /connexion) ne sont jamais bloqués.
  if (!isProtectedDemoAccount(email) && (await tooManyFailures(email))) {
    return { error: "Trop de tentatives échouées sur ce compte. Réessayez dans quelques minutes.", email };
  }
  try {
    const res = await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
    const u = res.user as unknown as { id: string; email: string; role?: string; active?: boolean };
    if (u.active === false) {
      await auth.api.signOut({ headers: await headers() });
      return { error: LOGIN_REASONS.desactive, email };
    }
    await audit({ id: u.id, email: u.email, role: u.role === "admin" ? "admin" : "responsable" }, "auth.login", {
      entityType: "user",
      entityId: u.id,
      summary: "Connexion réussie",
    });
  } catch (e) {
    if (e instanceof APIError) {
      // L'e-mail (en minuscules) sert d'identifiant : le journal repère ainsi les rafales d'échecs sur un même compte.
      await audit(null, "auth.failed", { entityType: "user", entityId: email, summary: `Échec de connexion pour ${email}` });
      return { error: "E-mail ou mot de passe incorrect. La tentative est inscrite au journal.", email };
    }
    throw e;
  }
  redirect(next);
}

export async function logout() {
  const u = await getCurrentUser();
  if (u) await audit(u, "auth.logout", { entityType: "user", entityId: u.id, summary: "Déconnexion" });
  await auth.api.signOut({ headers: await headers() });
  redirect("/connexion?raison=deconnecte");
}

export type PasswordState = { error?: string; ok?: string };

/** Changement de mot de passe en libre-service (obligatoire après un mot de passe provisoire). */
export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const u = await getCurrentUser();
  if (!u) redirect("/connexion");
  if (isProtectedDemoAccount(u.email)) return { error: DEMO_PROTECTED };
  const currentPassword = String(form.get("current") ?? "");
  const newPassword = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (newPassword.length < 10) return { error: "Le nouveau mot de passe doit compter au moins 10 caractères." };
  if (newPassword !== confirm) return { error: "Les deux saisies du nouveau mot de passe ne correspondent pas." };
  if (newPassword === currentPassword) return { error: "Choisissez un mot de passe différent de l'actuel." };
  try {
    await auth.api.changePassword({
      body: { currentPassword, newPassword, revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch (e) {
    if (e instanceof APIError) {
      await audit(u, "auth.password_failed", { entityType: "user", entityId: u.id, summary: "Échec du changement de mot de passe" });
      return { error: "Mot de passe actuel incorrect." };
    }
    throw e;
  }
  await ensureDb();
  await db.update(user).set({ mustChangePassword: false, updatedAt: new Date() }).where(eq(user.id, u.id));
  await audit(u, "auth.password_changed", { entityType: "user", entityId: u.id, summary: "Mot de passe modifié ; autres sessions fermées" });
  // Première connexion : l'espace s'ouvre. Sinon : confirmation sur « Mon compte ».
  redirect(u.mustChangePassword ? "/espace?bienvenue=1" : "/espace/compte?modifie=1");
}
