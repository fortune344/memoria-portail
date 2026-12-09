import { notFound } from "next/navigation";
import { requireEventAccess } from "@/lib/authz";
import { getEvent, listCommunities } from "@/lib/data";
import { updateEvent } from "@/lib/actions/events";
import { EventForm } from "@/components/EventForm";
import { PageHeader, BackLink } from "@/components/ui";

export const metadata = { title: "Modifier l'événement" };

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireEventAccess(id);
  const [e, comms] = await Promise.all([getEvent(id), listCommunities(u.role === "admin" ? {} : { ids: [u.communityId ?? "∅"] })]);
  if (!e) notFound();
  return (
    <div className="rise max-w-3xl">
      <BackLink href={`/espace/evenements/${id}?onglet=avant`}>{e.title}</BackLink>
      <PageHeader kicker="Avant" title="Modifier les informations" />
      <EventForm
        action={updateEvent.bind(null, id)}
        event={e}
        communities={comms.map((c) => ({ id: c.id, name: c.name }))}
        submitLabel="Enregistrer"
        cancelHref={`/espace/evenements/${id}?onglet=avant`}
      />
    </div>
  );
}
