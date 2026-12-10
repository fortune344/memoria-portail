import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { aiProvider, conventionsAiAllowed, PROVIDER_LABEL } from "@/lib/ai";
import { PageHeader } from "@/components/ui";
import { Assistant } from "@/components/Assistant";

export const metadata = { title: "Assistant" };

export default async function AssistantPage() {
  const u = await requireUser();
  const admin = u.role === "admin";
  const provider = aiProvider();

  if (provider === "repli") {
    return (
      <div className="rise mx-auto max-w-3xl">
        <PageHeader kicker="✦ IA" title="Assistant de l'archive" />
        <section className="card px-5 py-6">
          <p className="display text-[21px] leading-snug">L&apos;assistant n&apos;est pas configuré sur cette instance. Les bilans et exports fonctionnent sans lui.</p>
          <p className="mt-2 text-[14px] text-ink-2">
            Tous les chiffres de Mémoria sont calculés sans IA. Pour activer l&apos;assistant, l&apos;Institut ajoute une clé d&apos;IA (Gemini, gratuite, ou Claude) à la configuration du serveur.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/espace/impact" className="btn-primary btn-sm">Impact &amp; bilans</Link>
            <Link href="/espace/evenements" className="btn-ghost btn-sm">Rechercher un événement</Link>
          </div>
        </section>
      </div>
    );
  }

  const withConventions = admin && (await conventionsAiAllowed());
  const suggestions = admin
    ? [
        withConventions
          ? "Quelles conventions arrivent à échéance d'ici trois mois, et quelles communautés tiennent leur engagement ?"
          : "Quelles communautés ont été les plus actives ce trimestre ?",
        "Quelle communauté a touché le plus de jeunes femmes en 2026 ?",
        "Combien de hackathons avons-nous accueillis depuis 2025, et avec combien de participants ?",
        "Quels événements n'ont pas encore de compte rendu ?",
      ]
    : [
        "Combien de participants avons-nous réunis cette année ?",
        "Quel format d'événement attire le plus de monde ?",
        "Quels événements n'ont pas encore de compte rendu ?",
        "Résume nos trois derniers ateliers.",
      ];
  return (
    <div className="rise mx-auto max-w-3xl">
      <PageHeader
        kicker="✦ IA"
        title="Assistant de l'archive"
        description={
          <>
            Interrogez l&apos;historique en langage naturel. L&apos;assistant ne voit que {admin ? "les données de l'Institut" : "les données de votre communauté"}, jamais les coordonnées des référents
            {admin && !withConventions ? ", ni les conventions (désactivé par l'Institut)" : ""}.
            <span className="mt-1 block text-[12.5px] text-ink-3">Réponses rédigées par {PROVIDER_LABEL[provider]} : vérifiez les chiffres importants dans Impact &amp; bilans.</span>
          </>
        }
      />
      <Assistant suggestions={suggestions} />
    </div>
  );
}
