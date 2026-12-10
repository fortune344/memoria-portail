"use server";
import { z } from "zod";
import { and, eq, ne, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/lib/db";
import { user, account, session } from "@/db/schema";
import { requireAdmin, audit } from "@/lib/authz";
import { DEMO_PROTECTED, isProtectedDemoAccount } from "@/lib/demo";

export type UserFormState = {
  error?: string;
  ok?: string;
  created?: { email: string; password: string; name?: string };
  /** Saisie renvoyée avec une erreur : React 19 vide le formulaire après chaque envoi. */
  fields?: Record<string, string>;
};

/** Mot de passe provisoire lisible (sans caractères ambigus). */
function tempPassword() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(14));
  const s = [...bytes].map((b) => a[b % a.length]).join("");
  return `${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10)}`;
}

const Schema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(120),
  email: z.string().trim().toLowerCase().email("E-mail invalide"),
  role: z.enum(["admin", "responsable"]),
  communityId: z.string().optional(),
});

/** Création par l'Institut : mot de passe provisoire, à changer à la première connexion. */
export async function createUser(_: UserFormState, form: FormData): Promise<UserFormState> {
  const admin = await requireAdmin();
  const fields = Object.fromEntries(["name", "email", "role", "communityId"].map((k) => [k, String(form.get(k) ?? "")]));
  const parsed = Schema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  if (d.role === "responsable" && !d.communityId) return { error: "Un responsable doit être rattaché à une communauté.", fields };
  const [exists] = await db.select({ id: user.id }).from(user).where(eq(user.email, d.email));
  if (exists) return { error: "Un compte existe déjà avec cet e-mail.", fields };
  const id = crypto.randomUUID();
  const password = tempPassword();
  await db.insert(user).values({
    id,
    name: d.name,
    email: d.email,
    emailVerified: true,
    role: d.role,
    communityId: d.role === "responsable" ? d.communityId! : null,
    mustChangePassword: true,
  });
  await db.insert(account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: await hashPassword(password) });
  await audit(admin, "user.create", { entityType: "user", entityId: id, summary: `Création du compte ${d.email} (${d.role})` });
  revalidatePath("/espace/comptes");
  return { created: { email: d.email, password, name: d.name } };
}

/** Désactiver (déconnexion immédiate) ou réactiver un compte. */
export async function toggleUser(_: UserFormState, form: FormData): Promise<UserFormState> {
  const admin = await requireAdmin();
  const id = String(form.get("id"));
  const [u] = await db.select().from(user).where(eq(user.id, id)).limit(1);
  if (!u) return { error: "Compte introuvable." };
  if (isProtectedDemoAccount(u.email)) return { error: DEMO_PROTECTED };
  if (u.active) {
    if (id === admin.id) return { error: "Vous ne pouvez pas désactiver votre propre compte." };
    if (u.role === "admin") {
      const [others] = await db
        .select({ n: count() })
        .from(user)
        .where(and(eq(user.role, "admin"), eq(user.active, true), ne(user.id, id)));
      if (others.n === 0) return { error: "Impossible de désactiver le dernier admin actif." };
    }
  }
  await db.update(user).set({ active: !u.active, updatedAt: new Date() }).where(eq(user.id, id));
  if (u.active) await db.delete(session).where(eq(session.userId, id)); // déconnexion immédiate
  await audit(admin, u.active ? "user.disable" : "user.enable", {
    entityType: "user",
    entityId: id,
    summary: `${u.active ? "Désactivation" : "Réactivation"} du compte ${u.email}`,
  });
  revalidatePath("/espace/comptes");
  return { ok: u.active ? "Compte désactivé." : "Compte réactivé." };
}

/** Nouveau mot de passe provisoire : les sessions sont fermées, et il faudra le changer à la connexion. */
export async function resetPassword(_: UserFormState, form: FormData): Promise<UserFormState> {
  const admin = await requireAdmin();
  const id = String(form.get("id"));
  const [u] = await db.select().from(user).where(eq(user.id, id)).limit(1);
  if (!u) return { error: "Compte introuvable." };
  if (isProtectedDemoAccount(u.email)) return { error: DEMO_PROTECTED };
  const password = tempPassword();
  await db
    .update(account)
    .set({ password: await hashPassword(password), updatedAt: new Date() })
    .where(and(eq(account.userId, id), eq(account.providerId, "credential")));
  await db.update(user).set({ mustChangePassword: true, updatedAt: new Date() }).where(eq(user.id, id));
  await db.delete(session).where(eq(session.userId, id));
  await audit(admin, "user.reset_password", { entityType: "user", entityId: id, summary: `Réinitialisation du mot de passe de ${u.email}` });
  revalidatePath("/espace/comptes");
  return { created: { email: u.email, password, name: u.name } };
}
