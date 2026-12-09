import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Premier filtre (optimiste) : sans cookie de session, l'espace de gestion redirige vers la connexion.
 * Les vraies vérifications (session valide, rôle, périmètre) sont faites côté serveur dans chaque page,
 * action et route API (lib/authz.ts).
 */
export function proxy(req: NextRequest) {
  if (!getSessionCookie(req)) {
    const url = new URL("/connexion", req.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/espace/:path*"] };
