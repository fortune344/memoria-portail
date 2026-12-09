/**
 * Remet la base à zéro puis recharge la démonstration.
 * ⚠ Destructif : refuse de s'exécuter sur une base PostgreSQL sans CONFIRM_RESET=oui.
 */
import fs from "node:fs";
import path from "node:path";

(async () => {
  if (process.env.DATABASE_URL) {
    if (process.env.CONFIRM_RESET !== "oui") {
      console.error("✖ DATABASE_URL est défini : relancez avec CONFIRM_RESET=oui pour effacer cette base.");
      process.exit(1);
    }
    const postgres = (await import("postgres")).default;
    const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
    await sql.unsafe("drop schema if exists public cascade; create schema public; drop schema if exists drizzle cascade;");
    await sql.end();
  } else {
    fs.rmSync(path.join(process.cwd(), ".data", "pglite"), { recursive: true, force: true });
  }
  const { ensureDb } = await import("@/lib/db");
  await ensureDb();
  const { DEMO_ACCOUNTS } = await import("@/lib/seed");
  console.log("✔ Base réinitialisée. Comptes de démonstration :");
  for (const a of DEMO_ACCOUNTS) console.log(`   ${a.email}  /  ${a.password}  (${a.role})`);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
