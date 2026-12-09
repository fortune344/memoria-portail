import { requireAdmin } from "@/lib/authz";
import { createCommunity } from "@/lib/actions/communities";
import { CommunityForm } from "@/components/CommunityForm";
import { PageHeader, BackLink } from "@/components/ui";

export const metadata = { title: "Nouvelle communauté" };

export default async function NewCommunity() {
  await requireAdmin();
  return (
    <div className="rise max-w-3xl">
      <BackLink href="/espace/communautes">Communautés</BackLink>
      <PageHeader title="Nouvelle communauté" description="Inscription au registre des partenaires de l'Institut." />
      <CommunityForm action={createCommunity} isAdmin submitLabel="Créer la communauté" />
    </div>
  );
}
