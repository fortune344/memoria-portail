/**
 * Présence anonyme par QR : règles d'ouverture, agrégation et page HTML minimale.
 * Aucune donnée personnelle : une tranche d'âge et un genre par présence, rien d'autre
 * (ni nom, ni adresse IP, ni identifiant).
 */
import { randomBytes } from "node:crypto";
import type { CheckinAgg } from "@/lib/impact";

export const AGE_BANDS = ["moins_15", "15_24", "25_35", "plus_35"] as const;
export const GENDERS = ["femme", "homme", "nsp"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];
export type Gender = (typeof GENDERS)[number];
export type CheckinState = "ouverte" | "pas_encore" | "fermee";

const H = 3_600_000;
/** Durée du cookie anti-doublon et de l'ouverture manuelle. */
export const CHECKIN_HOURS = 12;

/**
 * État de la présence, dans cet ordre :
 * 1. fermée manuellement → fermée ;
 * 2. ouverte manuellement depuis moins de 12 h → ouverte ;
 * 3. sinon fenêtre automatique : de 2 h avant le début à 4 h après la fin (ou le début s'il n'y a pas de fin).
 */
export function checkinState(
  e: { startsAt: Date; endsAt: Date | null; checkinOpenedAt: Date | null; checkinClosedAt: Date | null },
  now: Date,
): CheckinState {
  if (e.checkinClosedAt) return "fermee";
  const t = now.getTime();
  if (e.checkinOpenedAt && t >= e.checkinOpenedAt.getTime() && t < e.checkinOpenedAt.getTime() + CHECKIN_HOURS * H) return "ouverte";
  const start = e.startsAt.getTime();
  const end = e.endsAt && e.endsAt.getTime() > start ? e.endsAt.getTime() : start;
  if (t < start - 2 * H) return "pas_encore";
  if (t <= end + 4 * H) return "ouverte";
  return "fermee";
}

type DateLike = Date | string;
/** État pour un événement tel que lu en base : un événement annulé a sa présence fermée. */
export function eventCheckinState(
  e: { status: string; startsAt: DateLike; endsAt: DateLike | null; checkinOpenedAt: DateLike | null; checkinClosedAt: DateLike | null },
  now = new Date(),
): CheckinState {
  if (e.status === "annule") return "fermee";
  const d = (v: DateLike | null) => (v ? new Date(v) : null);
  return checkinState({ startsAt: new Date(e.startsAt), endsAt: d(e.endsAt), checkinOpenedAt: d(e.checkinOpenedAt), checkinClosedAt: d(e.checkinClosedAt) }, now);
}

/** Jeunes = 15–24 + 25–35 ans ; femmes = « femme ». */
export function aggregateCheckins(rows: { ageBand: string; gender: string }[]): CheckinAgg {
  return {
    total: rows.length,
    youth: rows.filter((r) => r.ageBand === "15_24" || r.ageBand === "25_35").length,
    women: rows.filter((r) => r.gender === "femme").length,
  };
}

/** 16 octets aléatoires en base64url : 22 caractères, imprévisibles. */
export function newCheckinToken(): string {
  return randomBytes(16).toString("base64url");
}

export const isAgeBand = (v: unknown): v is AgeBand => typeof v === "string" && (AGE_BANDS as readonly string[]).includes(v);
export const isGender = (v: unknown): v is Gender => typeof v === "string" && (GENDERS as readonly string[]).includes(v);

/* ───────────── Page HTML (sans JavaScript, < 15 Ko) ───────────── */

export type CheckinView =
  | { kind: "form"; title: string; token: string; error?: string }
  | { kind: "merci" | "deja" | "fermee" | "pas_encore" | "inconnu"; title?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const AGE_LABELS: Record<AgeBand, string> = { moins_15: "Moins de 15 ans", "15_24": "15 – 24 ans", "25_35": "25 – 35 ans", plus_35: "Plus de 35 ans" };
const GENDER_LABELS: Record<Gender, string> = { femme: "Une femme", homme: "Un homme", nsp: "Je préfère ne pas le dire" };

const MESSAGES: Record<Exclude<CheckinView["kind"], "form">, { mark: string; head: string; body: string }> = {
  merci: { mark: "✓", head: "Merci, votre présence est comptée.", body: "Vous pouvez fermer cette page. Bon événement !" },
  deja: { mark: "✓", head: "Votre présence a déjà été comptée sur ce téléphone.", body: "Une seule réponse par personne : c'est ce qui rend les chiffres fiables." },
  fermee: { mark: "■", head: "La présence est fermée.", body: "Si vous avez bien participé, signalez-le à l'organisateur : il peut corriger les chiffres." },
  pas_encore: { mark: "◷", head: "La présence n'est pas encore ouverte.", body: "Elle s'ouvre 2 heures avant le début de l'événement. Revenez scanner le QR à ce moment-là." },
  inconnu: { mark: "?", head: "Ce QR code n'est plus valide.", body: "Il a peut-être été remplacé. Demandez le QR à jour à l'organisateur." },
};

const CSS = `*{box-sizing:border-box}body{margin:0;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f4f5f7;color:#0f1115}
main{max-width:460px;margin:0 auto;padding:22px 18px 28px}.k{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#6b7180;margin:0 0 6px}
h1{font:700 28px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.03em;margin:0 0 6px}p{margin:0 0 14px;color:#4a505c}fieldset{border:0;margin:18px 0 0;padding:0}
legend{font-weight:700;margin-bottom:8px;padding:0}label{display:flex;align-items:center;gap:12px;min-height:54px;margin:0 0 8px;padding:0 14px;border:1.5px solid #cfd4dc;border-radius:12px;background:#fff;font-size:17px}
label:has(input:checked){border-color:#0f1115;background:#0f1115;color:#fff}input{width:20px;height:20px;accent-color:#0f1115;margin:0}
button{width:100%;min-height:56px;margin-top:18px;border:0;border-radius:12px;background:#0f1115;color:#fff;font:700 18px system-ui,sans-serif}
.e{background:#fbe9e7;color:#b3261e;border-radius:10px;padding:10px 12px;font-weight:600}.m{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:#e3f1e7;color:#1b7f3b;font-size:26px;margin:14px 0 16px}
.b{display:block;margin-top:22px;padding:12px 14px;border-radius:10px;background:#eef0f3;color:#4a505c;font-size:14px;text-decoration:none}.b b{color:#0f1115}`;

function shell(title: string, body: string): string {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} · Présence</title><style>${CSS}</style></head><body><main>${body}<a class="b" href="/confidentialite#presence"><b>Données anonymes</b> : aucun nom, aucune adresse IP. En savoir plus</a></main></body></html>`;
}

const radios = <T extends string>(name: string, legend: string, labels: Record<T, string>) =>
  `<fieldset><legend>${legend}</legend>${(Object.keys(labels) as T[]).map((k) => `<label><input type="radio" name="${name}" value="${k}" required>${labels[k]}</label>`).join("")}</fieldset>`;

/** Page complète pour un état donné : HTML brut, CSS en ligne, sans JavaScript. */
export function checkinPage(view: CheckinView): string {
  if (view.kind === "form") {
    return shell(
      view.title,
      `<p class="k">Présence · Mémoria</p><h1>${esc(view.title)}</h1><p>Deux questions, dix secondes. Anonyme.</p>` +
        (view.error ? `<p class="e" role="alert">${esc(view.error)}</p>` : "") +
        `<form method="post" action="/p/${encodeURIComponent(view.token)}">${radios("ageBand", "Votre âge", AGE_LABELS)}${radios("gender", "Vous êtes", GENDER_LABELS)}<button type="submit">Je suis présent·e</button></form>`,
    );
  }
  const m = MESSAGES[view.kind];
  const ok = view.kind === "merci" || view.kind === "deja";
  return shell(
    view.title ?? "Mémoria",
    `<p class="k">Présence · Mémoria</p>${view.title ? `<h1>${esc(view.title)}</h1>` : ""}<div class="m"${ok ? "" : ' style="background:#eef0f3;color:#4a505c"'} aria-hidden="true">${m.mark}</div><p style="color:#0f1115;font-size:19px;font-weight:600">${m.head}</p><p>${m.body}</p>`,
  );
}
