import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DemoBanner } from "@/components/ui";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:px-6 md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" aria-label="Mémoria, accueil" className="flex items-center gap-3">
            <Logo sub={false} />
            <span className="hidden text-[13px] text-ink-3 lg:inline">Institut français du Togo</span>
          </Link>
          <nav aria-label="Portail public" className="hidden items-center gap-1 text-[14px] md:flex">
            <Link href="/#communautes" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">Communautés</Link>
            <Link href="/#agenda" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">Agenda</Link>
            <Link href="/vitrine" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">Vitrine 3D</Link>
          </nav>
          <div className="flex items-center justify-end gap-1">
            <Link href="/vitrine" className="rounded-lg px-3 py-2 text-[14px] text-ink-2 hover:text-ink md:hidden">Vitrine 3D</Link>
            <Link href="/connexion" className="btn-ghost btn-sm">Espace de gestion</Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-[13px] text-ink-2 sm:flex-row sm:justify-between sm:px-6">
          <p>Mémoria — portail des communautés partenaires de l&apos;Institut français du Togo · prototype Hackathon IFT 2026</p>
          <p className="flex gap-4">
            <Link href="/confidentialite" className="hover:text-ink">Données personnelles</Link>
            <Link href="/connexion" className="hover:text-ink">Connexion</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
