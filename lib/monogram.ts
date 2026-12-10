/** Monogramme d'une communauté : ses initiales, posées sur sa couleur. */

const SMALL = new Set(["de", "du", "des", "la", "le", "les", "l", "d", "et", "en", "au", "aux", "&"]);

/** Initiales des deux premiers mots significatifs (« Les Pros de la Tech » → « PT »). */
export function initials(name: string): string {
  const words = name
    .split(/[\s'’-]+/)
    .map((w) => w.trim())
    .filter((w) => w && !SMALL.has(w.toLowerCase()));
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const INK = "#0f1115";

function luminance(hex: string): number {
  const v = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(v.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Couleur de texte la plus contrastée sur `hex` : blanc ou encre. */
export function inkOn(hex: string): string {
  const l = luminance(hex);
  const onWhite = 1.05 / (l + 0.05);
  const onInk = (l + 0.05) / (luminance(INK) + 0.05);
  return onWhite >= onInk ? "#ffffff" : INK;
}
