/** Charge les données de démonstration (uniquement si la base ne contient encore aucun compte). */
import { sql } from "drizzle-orm";
import { db, ensureDb } from "@/lib/db";
import { user } from "@/db/schema";
import { DEMO_ACCOUNTS, seedDemo } from "@/lib/seed";

(async () => {
  process.env.SEED_DEMO = "false"; // on contrôle le chargement ici
  await ensureDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(user);
  if (n > 0) {
    console.log("ℹ La base contient déjà des comptes : rien n'est chargé (utilisez npm run db:reset).");
    process.exit(0);
  }
  await seedDemo(db);
  console.log("✔ Données de démonstration chargées. Comptes :");
  for (const a of DEMO_ACCOUNTS) console.log(`   ${a.email}  /  ${a.password}`);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
