import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireCommunityAccess } from "@/lib/authz";
import { db, ensureDb } from "@/lib/db";
import { events } from "@/db/schema";
import { getEvent, listCommunities } from "@/lib/data";
import { updateEvent } from "@/lib/actions/events";
import { EventForm } from "@/components/EventForm";
import { PageHeader, BackLink } from "@/components/ui";

export const metadata = { title: "Modifier l'événement" };

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await ensureDb();
  const [scope] = await db.select({ communityId: events.communityId }).from(events).where(eq(events.id, id)).limit(1);
  if (!scope) notFound();
  const u = await requireCommunityAccess(scope.communityId);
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
