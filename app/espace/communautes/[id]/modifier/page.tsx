import { notFound } from "next/navigation";
import { requireCommunityAccess } from "@/lib/authz";
import { getCommunity } from "@/lib/data";
import { updateCommunity } from "@/lib/actions/communities";
import { CommunityForm } from "@/components/CommunityForm";
import { PageHeader, BackLink } from "@/components/ui";

export default async function EditCommunity({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireCommunityAccess(id);
  const c = await getCommunity(id);
  if (!c) notFound();
  return (
    <div className="rise max-w-3xl">
      <BackLink href={`/espace/communautes/${id}`}>{c.name}</BackLink>
      <PageHeader title="Modifier la fiche" />
      <CommunityForm action={updateCommunity.bind(null, id)} community={c} isAdmin={u.role === "admin"} submitLabel="Enregistrer" />
    </div>
  );
}
