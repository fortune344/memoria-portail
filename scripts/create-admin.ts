/**
 * Crée un compte Admin Institut (mise en service réelle, avec SEED_DEMO=false).
 *   npm run admin:create -- prenom.nom@institutfrancais-togo.org "Prénom Nom"
 * Le mot de passe temporaire n'est affiché qu'une fois : le transmettre de vive voix.
 */
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db, ensureDb } from "@/lib/db";
import { account, auditLog, user } from "@/db/schema";

(async () => {
  const [email, ...nameParts] = process.argv.slice(2);
  const name = nameParts.join(" ").trim();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) {
    console.error('Usage : npm run admin:create -- email@domaine.org "Prénom Nom"');
    process.exit(1);
  }
  await ensureDb();
  const exists = await db.select({ id: user.id }).from(user).where(eq(user.email, email.toLowerCase())).limit(1);
  if (exists.length) {
    console.error("✖ Un compte existe déjà avec cette adresse.");
    process.exit(1);
  }
  const id = crypto.randomUUID();
  const password = randomBytes(12).toString("base64url");
  await db.insert(user).values({ id, name, email: email.toLowerCase(), emailVerified: true, role: "admin", communityId: null });
  await db.insert(account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: await hashPassword(password) });
  await db.insert(auditLog).values({ actorEmail: "cli", actorRole: "system", action: "user.create", entityType: "user", entityId: id, summary: `Compte admin créé en ligne de commande pour ${email}` });
  console.log(`✔ Compte admin créé : ${email}\n  Mot de passe temporaire : ${password}\n  (à changer dès la première connexion)`);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
