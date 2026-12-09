"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { ensureDb } from "@/lib/db";
import { audit, getCurrentUser } from "@/lib/authz";

export type LoginState = { error?: string; email?: string };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  await ensureDb();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Renseignez votre e-mail et votre mot de passe.", email };
  try {
    const res = await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
    const u = res.user as unknown as { id: string; email: string; role?: string; active?: boolean };
    if (u.active === false) {
      await auth.api.signOut({ headers: await headers() });
      return { error: "Ce compte est désactivé. Contactez l'Institut.", email };
    }
    await audit({ id: u.id, email: u.email, role: u.role === "admin" ? "admin" : "responsable" }, "auth.login", {
      entityType: "user",
      entityId: u.id,
      summary: "Connexion réussie",
    });
  } catch (e) {
    if (e instanceof APIError) {
      await audit(null, "auth.failed", { entityType: "user", summary: `Échec de connexion pour ${email}` });
      return {
        error: e.status === "TOO_MANY_REQUESTS" ? "Trop de tentatives. Réessayez dans une minute." : "E-mail ou mot de passe incorrect.",
        email,
      };
    }
    throw e;
  }
  redirect("/espace");
}

export async function logout() {
  const u = await getCurrentUser();
  if (u) await audit(u, "auth.logout", { entityType: "user", entityId: u.id, summary: "Déconnexion" });
  await auth.api.signOut({ headers: await headers() });
  redirect("/connexion");
}

export type PasswordState = { error?: string; ok?: string };

/** Changement de mot de passe en libre-service (indispensable après un mot de passe temporaire). */
export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const u = await getCurrentUser();
  if (!u) redirect("/connexion");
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
  await audit(u, "auth.password_changed", { entityType: "user", entityId: u.id, summary: "Mot de passe modifié ; autres sessions fermées" });
  // la session est renouvelée : on recharge la page pour afficher la confirmation
  redirect("/espace/compte?modifie=1");
}
