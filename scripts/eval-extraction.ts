/**
 * Banc d'essai de la lecture des conventions par l'IA : `npm run eval:ia`.
 * Lit les 3 conventions fictives de tests/fixtures/conventions (transmises en texte),
 * compare chaque champ à la sortie attendue et affiche le nombre de champs justes sur 15.
 * Sans clé d'IA, l'indique et s'arrête (code 0).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

(async () => {
  const { aiProvider, extractConvention, PROVIDER_LABEL } = await import("@/lib/ai");
  const { scoreExtraction } = await import("@/lib/ai/eval");
  const { geminiModel } = await import("@/lib/ai/gemini");
  const { CLAUDE_MODEL } = await import("@/lib/ai/claude");

  const provider = aiProvider();
  if (provider === "repli") {
    console.log("Aucune clé d'IA (GEMINI_API_KEY ou ANTHROPIC_API_KEY) : rien à évaluer.");
    process.exit(0);
  }
  const model = provider === "claude" ? CLAUDE_MODEL : geminiModel();
  console.log(`Fournisseur : ${PROVIDER_LABEL[provider]} — modèle ${model}\n`);

  const dir = path.resolve("tests/fixtures/conventions");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
  const rows: { name: string; score: string; wrong: string; ms: number }[] = [];
  let ok = 0;
  let total = 0;
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), "utf8");
    const expected = JSON.parse(readFileSync(path.join(dir, f.replace(/\.md$/, ".attendu.json")), "utf8"));
    const t0 = Date.now();
    try {
      const got = await extractConvention({ base64: Buffer.from(text, "utf8").toString("base64"), mediaType: "text/plain" });
      const r = scoreExtraction(expected, got as unknown as Record<string, unknown>);
      ok += r.score;
      total += r.total;
      rows.push({ name: f, score: `${r.score}/${r.total}`, wrong: r.wrong.map((w) => `${w}=${JSON.stringify((got as Record<string, unknown>)[w])}`).join(", ") || "—", ms: Date.now() - t0 });
    } catch (e) {
      total += 15;
      rows.push({ name: f, score: "échec", wrong: e instanceof Error ? e.message : String(e), ms: Date.now() - t0 });
    }
  }

  console.log("| Convention | Champs justes | Champs faux (valeur lue) | Durée |");
  console.log("|---|---|---|---|");
  for (const r of rows) console.log(`| ${r.name} | ${r.score} | ${r.wrong} | ${(r.ms / 1000).toFixed(1)} s |`);
  console.log(`\nTotal : ${ok}/${total} champs justes (${total ? Math.round((ok / total) * 100) : 0} %).`);
})();
