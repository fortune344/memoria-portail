import { requireAdmin } from "@/lib/authz";

/** Toute la section est verrouillée au niveau de la mise en page (en plus des contrôles de chaque requête). */
export default async function ConventionsLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
