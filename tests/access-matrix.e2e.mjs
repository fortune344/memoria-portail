/**
 * Matrice d'accès par rôle, contre un serveur lancé (Node seul, sans navigateur).
 *   BASE_URL=http://localhost:3000 node tests/access-matrix.e2e.mjs
 * Chaque route est appelée en anonyme, en responsable (Lomé JS Collective) et en admin ;
 * le tableau est affiché en Markdown, et le script sort en code 1 si une case diffère de l'attendu.
 */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

async function signIn(email, password) {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({ email, password }),
    redirect: "manual",
  });
  const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  if (!res.ok || !cookie) throw new Error(`Connexion impossible pour ${email} (${res.status})`);
  return cookie;
}

const call = (path, cookie, method = "GET") =>
  fetch(`${BASE}${path}`, {
    method,
    redirect: "manual",
    headers: { ...(cookie && { cookie }), Origin: BASE, ...(method === "POST" && { "Content-Type": "application/json" }) },
    ...(method === "POST" && { body: "{}" }),
  });

const who = {
  anonyme: null,
  responsable: await signIn("responsable@memoria.demo", "Commu-IFT-2026"),
  admin: await signIn("admin@memoria.demo", "Admin-IFT-2026"),
};

// Un événement de TechSœurs, lu sur la fiche de la communauté (vue admin).
const tstHtml = await (await call("/espace/communautes/c-tst", who.admin)).text();
const tstEvent = tstHtml.match(/\/espace\/evenements\/(e-[\w-]+)/)?.[1];
if (!tstEvent) throw new Error("Aucun événement TechSœurs trouvé sur la fiche admin");

const toLogin = (r) => r.status === 307 && (r.headers.get("location") ?? "").includes("/connexion");
const is = (...codes) => (r) => codes.includes(r.status);
const label = { 307: "307 → connexion" };

const ROWS = [
  ["/espace", "GET", { anonyme: toLogin, responsable: is(200), admin: is(200) }],
  ...["/espace/conventions", "/espace/journal", "/espace/comptes", "/espace/notion"].map((p) => [p, "GET", { anonyme: toLogin, responsable: is(404), admin: is(200) }]),
  ["/espace/communautes/c-tst", "GET", { anonyme: toLogin, responsable: is(404), admin: is(200) }],
  ["/api/ia/convention", "POST", { anonyme: is(401), responsable: is(403, 404) }],
  ["/api/conventions/cv-1/agenda", "GET", { anonyme: is(401), responsable: is(403), admin: is(200) }],
  ["/api/export/notion", "POST", { anonyme: is(401), responsable: is(403), admin: is(200, 503) }],
  // Hors périmètre : 404, comme pour les pages, pour ne pas révéler que l'événement existe.
  [`/api/presence/${tstEvent}`, "GET", { anonyme: is(401), responsable: is(403, 404), admin: is(200) }],
  ["/api/conventions/fichier/cv-1", "GET", { anonyme: is(401), responsable: is(403, 404) }],
  ["/api/export/evenements", "GET", { anonyme: is(401), responsable: is(200), admin: is(200) }],
  ["/p/demo-finale-ljc-2026", "GET", { anonyme: is(200) }],
  ["/p/jeton-inconnu", "GET", { anonyme: is(404) }],
];

const cols = ["anonyme", "responsable", "admin"];
const lines = ["| Route | Anonyme | Responsable | Admin |", "|---|---|---|---|"];
let gaps = 0;
for (const [path, method, expect] of ROWS) {
  const cells = [];
  for (const c of cols) {
    if (!expect[c]) {
      cells.push("—");
      continue;
    }
    const r = await call(path, who[c], method);
    const ok = expect[c](r);
    if (!ok) gaps++;
    cells.push(`${ok ? "✓" : "✖"} ${label[r.status] && toLogin(r) ? label[r.status] : r.status}`);
  }
  lines.push(`| ${method === "POST" ? "POST " : ""}\`${path}\` | ${cells.join(" | ")} |`);
}

// Cloisonnement des données : l'export d'un responsable ne contient que sa communauté,
// et l'IA refuse un compte rendu pour une autre communauté.
const csv = await (await call("/api/export/evenements?format=csv&communaute=c-tst", who.responsable)).text();
const noLeak = !csv.includes("TechSœurs");
const cr = await fetch(`${BASE}/api/ia/compte-rendu`, {
  method: "POST",
  redirect: "manual",
  headers: { cookie: who.responsable, Origin: BASE, "Content-Type": "application/json" },
  body: JSON.stringify({ communityId: "c-tst", title: "x", type: "atelier", date: "2026-01-01", venue: "x", notes: "notes de test suffisantes" }),
});
const crRefused = [403, 404].includes(cr.status);
if (!noLeak) gaps++;
if (!crRefused) gaps++;
lines.push("", `${noLeak ? "✓" : "✖"} Export d'un responsable : aucune ligne d'une autre communauté.`);
lines.push(`${crRefused ? "✓" : "✖"} Compte rendu IA pour une autre communauté : ${cr.status}.`);

const page = await (await call("/p/demo-finale-ljc-2026", null)).arrayBuffer();
const light = page.byteLength < 15_000;
if (!light) gaps++;
lines.push(`${light ? "✓" : "✖"} Page de pointage QR : ${page.byteLength.toLocaleString("fr-FR")} octets (limite 15 000).`);

console.log(lines.join("\n"));
if (gaps) {
  console.error(`\n${gaps} écart(s) avec la matrice attendue.`);
  process.exit(1);
}
console.log("\nMatrice conforme.");
