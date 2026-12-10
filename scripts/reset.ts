/**
 * Remet la base à zéro puis recharge la démonstration (même fonction que la tâche nocturne : resetDemo).
 * ⚠ Destructif : refuse de s'exécuter sur une base PostgreSQL sans CONFIRM_RESET=oui.
 */
(async () => {
  if (process.env.DATABASE_URL && process.env.CONFIRM_RESET !== "oui") {
    console.error("✖ DATABASE_URL est défini : relancez avec CONFIRM_RESET=oui pour effacer cette base.");
    process.exit(1);
  }
  const { db, ensureDb } = await import("@/lib/db");
  await ensureDb(); // migrations
  const { resetDemo, DEMO_ACCOUNTS } = await import("@/lib/seed");
  await resetDemo(db);
  console.log("✔ Base réinitialisée. Comptes de démonstration :");
  for (const a of DEMO_ACCOUNTS) console.log(`   ${a.email}  /  ${a.password}  (${a.role})`);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
