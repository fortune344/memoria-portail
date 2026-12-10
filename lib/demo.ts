import { DEMO_ACCOUNTS } from "@/lib/seed";

/** La démonstration est active sauf si SEED_DEMO vaut explicitement « false ». */
export const demoEnabled = () => process.env.SEED_DEMO !== "false";

/**
 * Comptes de démonstration protégés : ni désactivation, ni changement de mot de passe,
 * pour que le jury trouve toujours les identifiants affichés sur la page de connexion.
 */
export function isProtectedDemoAccount(email: string): boolean {
  if (!demoEnabled()) return false;
  const e = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.some((a) => a.email === e);
}

export const DEMO_PROTECTED = "Compte de démonstration protégé.";

export type DemoLoginCard = { label: string; email: string; password: string; hint: string };

const CARD_TEXT: Record<string, { label: string; hint: string }> = {
  "admin@memoria.demo": { label: "Admin Institut", hint: "Tout le portail, conventions, journal, comptes" },
  "responsable@memoria.demo": { label: "Responsable communauté", hint: "Lomé JS Collective uniquement" },
  "techsoeurs@memoria.demo": { label: "Responsable TechSœurs", hint: "TechSœurs Togo uniquement" },
};

/** Cartes « Comptes de test (jury) » de la page de connexion ; vide quand la démonstration est coupée. */
export function demoLoginCards(): DemoLoginCard[] {
  if (!demoEnabled()) return [];
  return DEMO_ACCOUNTS.map((a) => ({
    email: a.email,
    password: a.password,
    label: CARD_TEXT[a.email]?.label ?? a.name,
    hint: CARD_TEXT[a.email]?.hint ?? "",
  }));
}
