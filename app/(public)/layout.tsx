import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DemoBanner } from "@/components/ui";

const NAV = [
  { href: "/#agenda", label: "Agenda", desktopOnly: true },
  { href: "/#communautes", label: "Communautés" },
  { href: "/vitrine", label: "Vitrine 3D" },
];

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-plane">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Link href="/" aria-label="Mémoria, accueil" className="shrink-0">
            <Logo sub={false} />
          </Link>
          <nav aria-label="Portail public" className="-mx-1 flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto text-[14px] font-medium">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`${"desktopOnly" in n ? "hidden sm:block" : ""} shrink-0 rounded-full px-2 py-1.5 text-ink-2 sm:px-3 transition-colors hover:bg-plane hover:text-ink`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <Link href="/connexion" className="btn-primary btn-sm hidden shrink-0 rounded-full sm:inline-flex">
            Espace de gestion
          </Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-[13px] text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Logo sub={false} />
            <span className="text-ink-3">Portail des communautés partenaires de l&apos;Institut français du Togo</span>
          </div>
          <nav aria-label="Liens secondaires" className="flex gap-5">
            <Link href="/confidentialite" className="hover:text-ink">Données personnelles</Link>
            <Link href="/connexion" className="hover:text-ink">Espace de gestion</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
