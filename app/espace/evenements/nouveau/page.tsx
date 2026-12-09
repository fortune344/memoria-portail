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
      <PageHeader
        kicker="Nouvel événement"
        title="Annoncer un événement"
        description="Titre, date, lieu : trente secondes. La présence par QR, les chiffres et le compte rendu se complètent ensuite sur la fiche, au fil de l'événement."
      />
      <EventForm
        action={createEvent}
        communities={comms.map((c) => ({ id: c.id, name: c.name }))}
        defaultCommunityId={communaute ?? u.communityId ?? undefined}
        submitLabel="Créer l'événement"
        cancelHref="/espace/evenements"
      />
    </div>
  );
}
