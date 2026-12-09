import { requireUser } from "@/lib/authz";
import { listCommunities } from "@/lib/data";
import { createEvent } from "@/lib/actions/events";
import { EventForm } from "@/components/EventForm";
import { PageHeader, BackLink } from "@/components/ui";

export const metadata = { title: "Nouvel événement" };

export default async function NewEvent({ searchParams }: { searchParams: Promise<{ communaute?: string }> }) {
  const u = await requireUser();
  const { communaute } = await searchParams;
  const comms = await listCommunities(u.role === "admin" ? {} : { ids: [u.communityId ?? "∅"] });
  return (
    <div className="rise max-w-3xl">
      <BackLink href="/espace/evenements">Événements</BackLink>
      <PageHeader title="Nouvel événement" description="Planifiez un événement à venir ou archivez un événement passé avec son compte rendu." />
      <EventForm action={createEvent} communities={comms.map((c) => ({ id: c.id, name: c.name }))} defaultCommunityId={communaute ?? u.communityId ?? undefined} submitLabel="Enregistrer l'événement" />
    </div>
  );
}
