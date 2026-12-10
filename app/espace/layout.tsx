import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { getCommunity } from "@/lib/data";
import { todosForRequest } from "@/lib/todo-data";
import { logout } from "@/lib/actions/session";
import { Logo } from "@/components/Logo";
import { SideNav, BottomNav, Icon, type NavGroup, type NavItem } from "@/components/Nav";
import { DemoBanner } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  // Mot de passe provisoire : requireUser n'ouvre que « Mon compte » ; pas de navigation tant qu'il n'est pas changé.
  if (u.mustChangePassword) {
    return (
      <div className="min-h-dvh">
        <DemoBanner />
        <header className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-8">
          <Logo />
          <form action={logout}>
            <button className="inline-flex min-h-[40px] items-center gap-1.5 text-[13.5px] text-ink-2 hover:text-ink">
              <Icon name="out" className="h-4 w-4" /> Se déconnecter
            </button>
          </form>
        </header>
        <main className="mx-auto max-w-xl px-4 pt-8 pb-16 sm:px-6">{children}</main>
      </div>
    );
  }
  const isAdmin = u.role === "admin";
  const community = u.communityId ? await getCommunity(u.communityId) : null;
  const todoCount = (await todosForRequest(u)).length;

  const today: NavItem = { href: "/espace", label: "Aujourd'hui", icon: "today", badge: todoCount };
  const communities: NavItem = isAdmin
    ? { href: "/espace/communautes", label: "Communautés", icon: "people" }
    : { href: "/espace/communautes", label: "Ma communauté", short: "Communauté", icon: "people" };
  const events: NavItem = { href: "/espace/evenements", label: "Événements", icon: "calendar" };
  const conventions: NavItem = { href: "/espace/conventions", label: "Conventions", icon: "seal" };
  const impact: NavItem = { href: "/espace/impact", label: "Impact & bilans", short: "Bilans", icon: "chart" };
  const assistant: NavItem = { href: "/espace/assistant", label: "Assistant", icon: "spark" };
  const accounts: NavItem = { href: "/espace/comptes", label: "Comptes", icon: "key" };
  const journal: NavItem = { href: "/espace/journal", label: "Journal", icon: "log" };
  const integrations: NavItem = { href: "/espace/notion", label: "Intégrations", icon: "plug" };
  const me: NavItem = { href: "/espace/compte", label: "Mon compte", icon: "user" };

  const groups: NavGroup[] = isAdmin
    ? [
        { items: [today] },
        { label: "Registre", items: [communities, events, conventions] },
        { label: "Pilotage", items: [impact, assistant] },
        { label: "Administration", items: [accounts, journal, integrations] },
      ]
    : [{ items: [today] }, { label: "Registre", items: [communities, events] }, { label: "Pilotage", items: [impact, assistant] }];

  const mobile = isAdmin ? [today, events, communities, conventions] : [today, events, communities, impact];
  const more = isAdmin ? [impact, assistant, accounts, journal, integrations, me] : [assistant, me];
  const roleLine = isAdmin ? "Admin Institut" : `Responsable · ${community?.acronym ?? community?.name ?? "—"}`;

  return (
    <div className="min-h-dvh">
      <div className="print:hidden">
        <DemoBanner />
      </div>
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="print:hidden sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col border-r border-line bg-side px-3 py-4 lg:flex">
          <Link href="/espace" className="mb-2 px-2 py-1" aria-label="Mémoria — Aujourd'hui">
            <Logo />
          </Link>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <SideNav groups={groups} />
          </div>
          <div className="mt-3 border-t border-line px-2 pt-3">
            <Link href="/espace/compte" className="block truncate text-[13.5px] font-semibold hover:underline">
              {u.name}
            </Link>
            <p className="truncate text-[12px] text-ink-3">{roleLine}</p>
            <div className="mt-1.5 flex flex-col items-start text-[12.5px] text-ink-2">
              <form action={logout}>
                <button className="inline-flex min-h-[30px] items-center gap-1.5 whitespace-nowrap hover:text-ink">
                  <Icon name="out" className="h-4 w-4" /> Se déconnecter
                </button>
              </form>
              <Link href="/" className="inline-flex min-h-[30px] items-center whitespace-nowrap hover:text-ink">
                Voir le portail public ↗
              </Link>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="print:hidden sticky top-0 z-30 flex items-center justify-between border-b border-line bg-plane/90 px-4 py-2.5 backdrop-blur lg:hidden">
            <Link href="/espace" aria-label="Mémoria — Aujourd'hui">
              <Logo sub={false} />
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/espace/compte" className="max-w-[140px] truncate px-2 py-2 text-[12.5px] text-ink-2">
                {isAdmin ? "Admin" : community?.acronym}
              </Link>
              <form action={logout}>
                <button className="grid h-10 w-10 place-items-center rounded-lg text-ink-2 hover:bg-white" aria-label="Se déconnecter">
                  <Icon name="out" className="h-5 w-5" />
                </button>
              </form>
            </div>
          </header>
          <main className="px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12 print:p-0">{children}</main>
        </div>
      </div>
      <div className="print:hidden">
        <BottomNav items={mobile} more={more} />
      </div>
    </div>
  );
}
