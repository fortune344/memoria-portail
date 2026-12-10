/** Règles d'accès pures (sans I/O), partagées par lib/authz.ts et les tests. */
export type Role = "admin" | "responsable";
export type Principal = { role: Role; communityId: string | null; active?: boolean };

/** Un Admin Institut gère tout ; un responsable ne gère que sa propre communauté. */
export function canManageCommunity(u: Principal, communityId: string) {
  if (u.active === false) return false;
  return u.role === "admin" || (u.communityId !== null && u.communityId === communityId);
}

/** Le registre des conventions est réservé aux administrateurs, sans exception. */
export function canAccessConventions(u: Principal | null) {
  return !!u && u.active !== false && u.role === "admin";
}

/** Adresse IP tronquée pour le journal (minimisation des données). */
export function maskIp(ip: string | null | undefined) {
  if (!ip) return null;
  const v4 = ip.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0`;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return maskIp(mapped[1]);
  if (ip.includes(":")) {
    // Au plus les trois premiers groupes, en s'arrêtant à la partie abrégée (« :: »).
    const head: string[] = [];
    for (const g of ip.split(":")) {
      if (!g || head.length === 3) break;
      head.push(g);
    }
    return head.join(":") + "::";
  }
  return null;
}
