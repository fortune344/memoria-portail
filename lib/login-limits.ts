/** Limite des essais de connexion : au-delà de MAX_FAILURES échecs pour un même e-mail dans la fenêtre, la connexion est refusée. */
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 10 * 60_000;
