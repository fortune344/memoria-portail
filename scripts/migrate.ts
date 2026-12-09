/** Applique les migrations SQL (et charge la démo si la base est vide, sauf SEED_DEMO=false). */
import { dbKind, ensureDb } from "@/lib/db";

ensureDb()
  .then(() => {
    console.log(`✔ Base à jour (${dbKind}).`);
    process.exit(0);
  })
  .catch((e) => {
    console.error("✖ Migration impossible :", e);
    process.exit(1);
  });
