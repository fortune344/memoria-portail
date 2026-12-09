/** Affiches génératives dessinées sur <canvas> — utilisées par la scène 3D et par la version légère. */

export type VEvent = {
  id: string;
  title: string;
  type: string; // libellé (« Atelier »…)
  dateLabel: string; // « 12 mars 2026 »
  day: string; // « 12 »
  mon: string; // « MARS »
  year: string; // « 2026 »
  monthKey: string; // « 2026-03 »
  monthLabel: string; // « MARS 2026 »
  venue: string;
  summary: string;
  communityId: string;
  communityName: string;
  communitySlug: string;
  color: string;
  participants: number;
  youth: number;
  women: number;
  upcoming: boolean;
};

export type VCommunity = { id: string; name: string; acronym: string; color: string; slug: string };

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex: string, to: [number, number, number], k: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.round(r + (to[0] - r) * k)},${Math.round(g + (to[1] - g) * k)},${Math.round(b + (to[2] - b) * k)})`;
}
export const shade = (hex: string) => ({ c: hex, d: mix(hex, [8, 7, 14], 0.62), l: mix(hex, [255, 255, 255], 0.72) });

/** Générateur pseudo-aléatoire déterministe : la même affiche à chaque visite. */
export function seeded(str: string) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let s = ((h >>> 0) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const DISPLAY = 'Impact, "Arial Black", "Helvetica Neue", system-ui, sans-serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.toUpperCase().split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}

export const POSTER_RATIO = 1.4;

export function drawPoster(e: VEvent, W: number): HTMLCanvasElement {
  const s = W / 512;
  const H = Math.round(W * POSTER_RATIO);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const P = shade(e.color);
  const r = seeded(e.id);

  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, P.d);
  gr.addColorStop(1, "#09080e");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);

  // Forme principale (disque ou demi-disque) + trame de points
  const cx = (120 + r() * 270) * s, cy = (170 + r() * 90) * s, rad = (120 + r() * 60) * s;
  g.fillStyle = P.c;
  g.beginPath();
  if (r() > 0.45) g.arc(cx, cy, rad, 0, Math.PI * 2);
  else {
    g.arc(cx, cy + rad * 0.35, rad, Math.PI, 0);
    g.closePath();
  }
  g.fill();
  g.save();
  g.beginPath();
  g.arc(cx, cy, rad * 0.58, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = P.l;
  for (let yy = cy - rad; yy < cy + rad; yy += 12 * s)
    for (let xx = cx - rad; xx < cx + rad; xx += 12 * s) {
      g.beginPath();
      g.arc(xx, yy, 3.1 * s, 0, Math.PI * 2);
      g.fill();
    }
  g.restore();

  // Bandes obliques
  g.save();
  g.translate(W / 2, 355 * s);
  g.rotate(((-11 - r() * 6) * Math.PI) / 180);
  for (let i = 0; i < 4; i++) {
    g.globalAlpha = 0.5 + r() * 0.45;
    g.fillStyle = i % 2 ? P.l : P.c;
    g.fillRect(-W, (i * 28 - 42) * s, W * 2, 12 * s);
  }
  g.restore();
  g.globalAlpha = 1;

  // En-tête
  g.textBaseline = "alphabetic";
  g.fillStyle = P.l;
  g.font = `800 ${22 * s}px ${SANS}`;
  g.fillText(e.type.toUpperCase(), 30 * s, 54 * s);
  g.textAlign = "right";
  g.fillText(e.year, W - 30 * s, 54 * s);
  g.textAlign = "left";
  g.globalAlpha = 0.85;
  g.font = `600 ${17 * s}px ${SANS}`;
  g.fillText(e.communityName, 30 * s, 82 * s);
  g.globalAlpha = 1;

  // Titre
  g.font = `900 ${44 * s}px ${DISPLAY}`;
  let L = wrap(g, e.title, W - 60 * s);
  if (L.length > 3) {
    L = L.slice(0, 3);
    L[2] += "…";
  }
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(0,0,0,.6)";
  g.shadowBlur = 14 * s;
  L.forEach((l, i) => g.fillText(l, 30 * s, (462 + i * 48) * s));
  g.shadowBlur = 0;

  // Date
  g.font = `900 ${118 * s}px ${DISPLAY}`;
  g.fillStyle = "#fff";
  g.fillText(e.day, 26 * s, 690 * s);
  g.font = `900 ${52 * s}px ${DISPLAY}`;
  g.fillStyle = P.c;
  g.textAlign = "right";
  g.fillText(e.mon, W - 30 * s, 690 * s);
  g.textAlign = "left";
  g.fillRect(30 * s, 702 * s, W - 60 * s, 4 * s);

  if (e.upcoming) {
    g.save();
    g.translate(W - 30 * s, 100 * s);
    g.fillStyle = "#fff";
    const label = "À VENIR";
    g.font = `800 ${18 * s}px ${SANS}`;
    const tw = g.measureText(label).width;
    g.fillRect(-tw - 24 * s, 0, tw + 24 * s, 32 * s);
    g.fillStyle = "#09080e";
    g.fillText(label, -tw - 12 * s, 23 * s);
    g.restore();
  }
  return c;
}
