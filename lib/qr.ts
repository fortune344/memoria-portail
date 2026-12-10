import "server-only";
import QRCode from "qrcode";

/**
 * QR code en SVG, généré côté serveur (bibliothèque libre « qrcode », MIT).
 * Correction d'erreur « M » : reste lisible projeté sur un écran ou imprimé sur une affiche un peu froissée.
 * Fond transparent : la page choisit le sien (blanc sur l'affiche, carte claire sur l'écran Jour J).
 */
export async function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    color: { dark: "#0f1115ff", light: "#00000000" },
  });
}

/** Adresse publique de l'instance (pour l'URL encodée dans le QR). */
export function publicBaseUrl(reqHost?: string | null, proto = "https"): string {
  const env = process.env.PUBLIC_URL ?? process.env.BETTER_AUTH_URL;
  if (env) return env.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return reqHost ? `${reqHost.startsWith("localhost") ? "http" : proto}://${reqHost}` : "http://localhost:3000";
}
