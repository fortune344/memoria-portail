import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/authz";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Connexion" };
export const dynamic = "force-dynamic";

export default async function ConnexionPage() {
  if (await getCurrentUser()) redirect("/espace");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <h1 className="text-[28px] font-bold tracking-tight">Espace de gestion</h1>
          <p className="mt-1 mb-7 text-[15px] text-ink-2">
            Réservé à l&apos;équipe de l&apos;Institut et aux responsables des communautés partenaires.
          </p>
          <LoginForm />
        </div>
        <p className="text-[12px] text-ink-3">
          Les comptes sont créés par l&apos;Institut. <Link href="/confidentialite" className="underline">Données personnelles</Link>
        </p>
      </div>
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute inset-0 opacity-90">
          {Array.from({ length: 64 }).map((_, i) => {
            const colors = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
            const h = 20 + ((i * 37) % 60);
            return (
              <span
                key={i}
                className="absolute bottom-0 w-[3px] rounded-t-full"
                style={{ left: `${3 + i * 1.5}%`, height: `${h}%`, background: colors[i % 8], opacity: 0.35 + ((i * 13) % 50) / 100 }}
              />
            );
          })}
        </div>
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="max-w-md text-[32px] font-bold leading-[1.1] tracking-tight">
            Chaque atelier, chaque meetup, chaque convention : la mémoire des communautés tech de Lomé.
          </p>
          <p className="mt-4 max-w-md text-white/60">Chaque fil est un événement accueilli à l&apos;Institut.</p>
        </div>
      </div>
    </div>
  );
}
