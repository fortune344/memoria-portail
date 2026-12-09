import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCommunityAccess } from "@/lib/authz";
import { getEvent } from "@/lib/data";
import { deleteEvent } from "@/lib/actions/events";
import { ConfirmButton } from "@/components/ConfirmButton";
import { renderMarkdown } from "@/lib/markdown";
import { Card, CardTitle, Badge, StatTile, BackLink } from "@/components/ui";
import { EVENT_TYPES, EVENT_STATUS, fmtDate, fmtTime, fmtDateTime, pct } from "@/lib/format";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEvent(id);
  if (!e) notFound();
  await requireCommunityAccess(e.communityId);
  const start = new Date(e.startsAt);
  return (
    <div className="rise max-w-4xl space-y-4">
      <BackLink href="/espace/evenements">Événements</BackLink>
      <header className="card overflow-hidden">
        <div className="h-1.5" style={{ background: e.communityColor }} />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge tone={e.status === "realise" ? "good" : e.status === "annule" ? "crit" : "info"}>{EVENT_STATUS[e.status]}</Badge>
              <Badge>{EVENT_TYPES[e.type]}</Badge>
              {!e.isPublic && <Badge tone="dark">Non public</Badge>}
            </div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight">{e.title}</h1>
            <p className="mt-1 text-[15px] text-ink-2">
              <Link href={`/espace/communautes/${e.communityId}`} className="font-medium text-ink underline-offset-2 hover:underline">{e.communityName}</Link>
              {" · "}{fmtDate(start)} à {fmtTime(start)}{e.endsAt && ` – ${fmtTime(new Date(e.endsAt))}`} · {e.venue}
            </p>
            {e.summary && <p className="mt-3 text-[15px]">{e.summary}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href={`/espace/evenements/${e.id}/modifier`} className="btn-primary btn-sm">Modifier</Link>
            <form action={deleteEvent}>
              <input type="hidden" name="id" value={e.id} />
              <ConfirmButton message="Supprimer définitivement cet événement et son compte rendu ?" className="btn-danger btn-sm">Supprimer</ConfirmButton>
            </form>
          </div>
        </div>
      </header>

      {e.status === "realise" && (
        <div className="grid grid-cols-3 gap-3">
          <StatTile label="Participants" value={String(e.participantsTotal)} />
          <StatTile label="Jeunes 15–35" value={`${pct(e.participantsYouth, e.participantsTotal)} %`} hint={`${e.participantsYouth} jeunes`} />
          <StatTile label="Femmes" value={`${pct(e.participantsWomen, e.participantsTotal)} %`} hint={`${e.participantsWomen} participantes`} />
        </div>
      )}

      <Card>
        <CardTitle aside={e.reportByAi ? "✦ rédigé avec l'IA, relu" : undefined}>Compte rendu</CardTitle>
        <div className="px-5 pb-5">
          {e.report ? (
            <div className="prose-memoria" dangerouslySetInnerHTML={{ __html: renderMarkdown(e.report) }} />
          ) : (
            <div className="rounded-xl border border-dashed border-line-2 p-5 text-center">
              <p className="font-medium">Pas encore de compte rendu</p>
              <p className="mt-1 text-[14px] text-ink-2">Dictez vos notes : l&apos;IA rédige un brouillon structuré en quelques secondes.</p>
              <Link href={`/espace/evenements/${e.id}/modifier`} className="btn-primary btn-sm mt-3">Rédiger le compte rendu</Link>
            </div>
          )}
        </div>
      </Card>
      <p className="text-[12px] text-ink-3">Créé le {fmtDateTime(e.createdAt)} · modifié le {fmtDateTime(e.updatedAt)}</p>
    </div>
  );
}
