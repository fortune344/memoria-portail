import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6 text-center">
      <div>
        <LogoMark size={40} />
        <h1 className="mt-4 text-[28px] font-bold tracking-tight">Page introuvable</h1>
        <p className="mt-1 text-ink-2">Cette page n&apos;existe pas, ou vous n&apos;avez pas les droits pour la consulter.</p>
        <Link href="/" className="btn-primary mt-5">Retour à l&apos;accueil</Link>
      </div>
    </div>
  );
}
