import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DemoBanner } from "@/components/ui";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-plane/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="Accueil Mémoria"><Logo /></Link>
          <nav className="flex items-center gap-1 text-[14px] sm:gap-2">
            <Link href="/#communautes" className="hidden rounded-lg px-3 py-2 text-ink-2 hover:text-ink sm:block">Communautés</Link>
            <Link href="/#agenda" className="hidden rounded-lg px-3 py-2 text-ink-2 hover:text-ink sm:block">Agenda</Link>
            <Link href="/vitrine" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">Vitrine 3D</Link>
            <Link href="/connexion" className="btn-primary btn-sm">Espace de gestion</Link>
          </nav>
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
