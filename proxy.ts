import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Premier filtre (optimiste) : sans cookie de session, l'espace de gestion redirige vers la connexion,
 * en gardant la page demandée (« suite ») pour y revenir après connexion.
 * Le chemin demandé est aussi transmis au serveur (en-tête x-memoria-path) : requireUser s'en sert
 * quand un cookie existe mais que la session est refusée (expirée, révoquée).
 * Les vraies vérifications (session valide, rôle, périmètre) sont faites côté serveur dans chaque page,
 * action et route API (lib/authz.ts).
 */
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname + req.nextUrl.search;
  if (!getSessionCookie(req)) {
    const url = new URL("/connexion", req.url);
    if (path !== "/espace") url.searchParams.set("suite", path);
    return NextResponse.redirect(url);
  }
  const headers = new Headers(req.headers);
  headers.set("x-memoria-path", path);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/espace/:path*"] };
