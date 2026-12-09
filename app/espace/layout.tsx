import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { getCommunity } from "@/lib/data";
import { logout } from "@/lib/actions/session";
import { Logo } from "@/components/Logo";
import { SideNav, BottomNav, type NavItem } from "@/components/Nav";
import { DemoBanner } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const isAdmin = u.role === "admin";
  const community = u.communityId ? await getCommunity(u.communityId) : null;

  const items: NavItem[] = [
    { href: "/espace", label: "Tableau de bord", icon: "home", mobile: true },
    { href: "/espace/communautes", label: isAdmin ? "Communautés" : "Ma communauté", icon: "people", mobile: true },
    { href: "/espace/evenements", label: "Événements", icon: "calendar", mobile: true },
    ...(isAdmin ? [{ href: "/espace/conventions", label: "Conventions", icon: "seal", adminOnly: true, mobile: true }] : []),
    { href: "/espace/impact", label: "Impact & bilans", icon: "chart", mobile: !isAdmin },
    { href: "/espace/assistant", label: "Assistant IA", icon: "spark" },
    ...(isAdmin
      ? [
          { href: "/espace/journal", label: "Journal d'audit", icon: "log", adminOnly: true },
          { href: "/espace/comptes", label: "Comptes", icon: "key", adminOnly: true },
        ]
      : []),
  ];

  return (
    <div className="min-h-dvh">
      <div className="print:hidden"><DemoBanner /></div>
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="print:hidden sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-line px-3 py-5 lg:flex">
          <Link href="/espace" className="mb-6 px-2">
            <Logo />
          </Link>
          <SideNav items={items} />
          <div className="mt-auto space-y-3 px-2">
            <Link href="/" className="block text-[13px] text-ink-2 hover:text-ink">
              Voir le portail public ↗
            </Link>
            <div className="rounded-xl border border-line bg-white p-3">
              <Link href="/espace/compte" className="block truncate text-[13px] font-semibold hover:underline">{u.name}</Link>
              <p className="truncate text-[12px] text-ink-2">
                {isAdmin ? "Admin Institut" : `Responsable · ${community?.name ?? "—"}`}
              </p>
              <form action={logout}>
                <button className="mt-2 text-[12px] font-medium text-ink-2 underline-offset-2 hover:text-ink hover:underline">
                  Se déconnecter
                </button>
              </form>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="print:hidden sticky top-0 z-30 flex items-center justify-between border-b border-line bg-plane/90 px-4 py-3 backdrop-blur lg:hidden">
            <Link href="/espace">
              <Logo sub={false} />
            </Link>
            <form action={logout} className="flex items-center gap-2">
              <Link href="/espace/compte" className="max-w-[140px] truncate text-[12px] text-ink-2 underline-offset-2 hover:underline">{isAdmin ? "Admin Institut" : community?.acronym}</Link>
              <button className="btn-ghost btn-sm">Sortir</button>
            </form>
          </header>
          <main className="px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">{children}</main>
        </div>
      </div>
      <div className="print:hidden"><BottomNav items={items} /></div>
    </div>
  );
}
