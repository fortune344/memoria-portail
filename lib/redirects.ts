/**
 * Retour après connexion : seul un chemin de l'espace de gestion est accepté
 * (« /espace », « /espace/… », « /espace?… », « /espace#… »). Tout le reste — autre site,
 * « // », barre oblique inverse, encodage de « / », « .. », espaces ou caractères de contrôle — renvoie « /espace ».
 */
export function safeNext(p: string | null | undefined): string {
  if (typeof p !== "string") return "/espace";
  if (!/^\/espace(?:[/?#]|$)/.test(p)) return "/espace";
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\x00-\x1f\x7f]|\/\/|%2f|%5c|%00|\/\.\.?(?:[/?#]|$)/i.test(p)) return "/espace";
  return p;
}

/** Messages de la page de connexion selon le paramètre « raison ». */
export const LOGIN_REASONS = {
  expiree: "Votre session a expiré. Reconnectez-vous.",
  deconnecte: "Vous êtes déconnecté.",
  desactive: "Ce compte est désactivé. Contactez l'administrateur de l'Institut.",
} as const;

export function loginReason(r: string | null | undefined): string | null {
  return r && Object.hasOwn(LOGIN_REASONS, r) ? LOGIN_REASONS[r as keyof typeof LOGIN_REASONS] : null;
}
