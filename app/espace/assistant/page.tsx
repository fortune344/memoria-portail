import { requireUser } from "@/lib/authz";
import { aiEnabled } from "@/lib/ai";
import { PageHeader } from "@/components/ui";
import { Assistant } from "@/components/Assistant";

export const metadata = { title: "Assistant IA" };

export default async function AssistantPage() {
  const u = await requireUser();
  const admin = u.role === "admin";
  const suggestions = admin
    ? [
        "Quelles conventions arrivent à échéance d'ici trois mois, et que faut-il décider ?",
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
            Interrogez l&apos;historique en langage naturel. L&apos;assistant ne voit que {admin ? "les données de l'Institut" : "les données de votre communauté"}, jamais les coordonnées des référents.
            {!aiEnabled() && <span className="mt-1 block text-[13px] text-warn-ink">▲ IA non configurée sur ce déploiement : recherche simple par mots-clés.</span>}
          </>
        }
      />
      <Assistant suggestions={suggestions} />
    </div>
  );
}
