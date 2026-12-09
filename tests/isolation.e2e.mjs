/**
 * Test de bout en bout du cloisonnement des rôles, contre un serveur lancé.
 *   BASE_URL=http://localhost:3000 node tests/isolation.e2e.mjs
 * Vérifie qu'un Responsable communauté ne peut ni voir les conventions, ni le journal,
 * ni les comptes, ni les données d'une autre communauté — par l'interface comme par l'API.
 */
import { createRequire } from "node:module";
// Playwright est requis mais pas installé par défaut (npm i -D playwright pour l’exécuter ailleurs).
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let failures = 0;
const check = (label, ok, detail = "") => {
  console.log(`${ok ? "✔" : "✖"} ${label}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
};

const browser = await chromium.launch();
try {
  // 1. Visiteur anonyme
  const anon = await (await browser.newContext()).newPage();
  let r = await anon.goto(`${BASE}/espace`);
  check("anonyme : /espace redirige vers la connexion", anon.url().includes("/connexion"));
  r = await anon.request.get(`${BASE}/api/export/evenements`);
  check("anonyme : export refusé", r.status() === 401, String(r.status()));
  r = await anon.request.get(`${BASE}/api/conventions/fichier/x`);
  check("anonyme : fichier de convention refusé", r.status() === 401, String(r.status()));

  // 2. Responsable de Lomé JS Collective
  const p = await (await browser.newContext()).newPage();
  await p.goto(`${BASE}/connexion`);
  await p.fill("#email", "responsable@memoria.demo");
  await p.fill("#password", "Commu-IFT-2026");
  await p.click('button:has-text("Se connecter")');
  await p.waitForURL("**/espace");
  for (const path of ["/espace/conventions", "/espace/conventions/cv-1", "/espace/journal", "/espace/comptes", "/espace/communautes/c-tst"]) {
    const res = await p.goto(`${BASE}${path}`);
    check(`responsable : ${path} introuvable`, res.status() === 404, String(res.status()));
  }
  const own = await p.goto(`${BASE}/espace/communautes/c-ljc`);
  check("responsable : sa propre communauté est accessible", own.status() === 200, String(own.status()));

  const api = await p.evaluate(async () => {
    const out = {};
    out.convention = (await fetch("/api/ia/convention", { method: "POST", body: new FormData() })).status;
    out.notion = (await fetch("/api/export/notion", { method: "POST", body: "{}" })).status;
    out.fichier = (await fetch("/api/conventions/fichier/cv-1")).status;
    out.crOther = (
      await fetch("/api/ia/compte-rendu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ communityId: "c-tst", title: "x", type: "atelier", date: "2026-01-01", venue: "x", notes: "notes de test suffisantes" }),
      })
    ).status;
    const csv = await (await fetch("/api/export/evenements?format=csv&communaute=c-tst")).text();
    out.exportLeak = csv.includes("TechSœurs");
    return out;
  });
  check("responsable : analyse IA de convention refusée", api.convention === 403, String(api.convention));
  check("responsable : export Notion refusé", api.notion === 403, String(api.notion));
  check("responsable : fichier de convention refusé", api.fichier === 403 || api.fichier === 404, String(api.fichier));
  check("responsable : compte rendu IA pour une autre communauté refusé", api.crOther === 403, String(api.crOther));
  check("responsable : l'export ne contient aucune autre communauté", api.exportLeak === false);
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} échec(s)` : "\nCloisonnement vérifié.");
process.exit(failures ? 1 : 0);
