import { notFound } from "next/navigation";
import { requireCommunityAccess } from "@/lib/authz";
import { getEvent, listCommunities } from "@/lib/data";
import { updateEvent } from "@/lib/actions/events";
import { EventForm } from "@/components/EventForm";
import { PageHeader, BackLink } from "@/components/ui";

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEvent(id);
  if (!e) notFound();
  const u = await requireCommunityAccess(e.communityId);
  const comms = await listCommunities(u.role === "admin" ? {} : { ids: [u.communityId ?? "∅"] });
  return (
    <div className="rise max-w-3xl">
      <BackLink href={`/espace/evenements/${id}`}>{e.title}</BackLink>
      <PageHeader title="Modifier l'événement" />
      <EventForm action={updateEvent.bind(null, id)} event={e} communities={comms.map((c) => ({ id: c.id, name: c.name }))} submitLabel="Enregistrer" />
    </div>
  );
}
