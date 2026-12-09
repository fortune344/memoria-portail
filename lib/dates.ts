/**
 * Saisie et affichage des dates au format français, quelle que soit la langue du navigateur.
 * Lomé est à l'heure GMT toute l'année : l'heure locale est l'heure UTC.
 */

const pad = (n: number) => String(n).padStart(2, "0");

export function parseFrDateTime(date: string, time?: string): Date | null {
  const m = date.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let hours = 0;
  let minutes = 0;
  if (time && time.trim()) {
    const t = time.trim().match(/^(\d{1,2})[:h](\d{2})$/);
    if (!t) return null;
    hours = Number(t[1]);
    minutes = Number(t[2]);
    if (hours > 23 || minutes > 59) return null;
  }
  const d = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  // Rejette les dates qui « débordent » (31/02 → 03/03).
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return d;
}

export function formatFrDate(d: Date): string {
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

export function formatFrTime(d: Date): string {
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
