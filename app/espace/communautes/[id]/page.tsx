import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCommunityAccess } from "@/lib/authz";
import { getCommunity, listReferents, getStats } from "@/lib/data";
import { listConventions, STATE_LABEL } from "@/lib/conventions";
import { addReferent, deleteReferent } from "@/lib/actions/communities";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ReferentForm } from "@/components/ReferentForm";
import { Card, CardTitle, Badge, StatTile, BackLink } from "@/components/ui";
import { MemoryStrip } from "@/components/charts";
import { fmtNum, fmtDate, fmtDateShort, pct, COMMUNITY_STATUS, EVENT_TYPES, EVENT_STATUS } from "@/lib/format";

export default async function CommunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireCommunityAccess(id);
  const c = await getCommunity(id);
  if (!c) notFound();
  const isAdmin = u.role === "admin";
  const [refs, stats, convs] = await Promise.all([
    listReferents(id),
    getStats({ communityId: id }),
    isAdmin ? listConventions().then((l) => l.filter((x) => x.communityId === id)) : Promise.resolve([]),
  ]);
  const events = [...stats.events].reverse();
  const first = stats.events[0]?.startsAt;
  const now = new Date();
  const stripTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 1));

  return (
    <div className="rise space-y-5">
      {isAdmin && <BackLink href="/espace/communautes">Communautés</BackLink>}
      <header className="card overflow-hidden">
        <div className="h-2" style={{ background: c.color }} />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Badge tone={c.status === "active" ? "good" : c.status === "en_veille" ? "warn" : "neutral"}>{COMMUNITY_STATUS[c.status]}</Badge>
              {c.isPublic ? <Badge>Publique</Badge> : <Badge tone="dark">Non publiée</Badge>}
            </div>
            <h1 className="text-[28px] font-bold tracking-tight">{c.name}</h1>
            <p className="text-[14px] text-ink-2">{[c.acronym, c.quartier, c.foundedYear && `créée en ${c.foundedYear}`].filter(Boolean).join(" · ")}</p>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed">{c.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.themes.split(",").filter(Boolean).map((t) => <Badge key={t}>{t.trim()}</Badge>)}
            </div>
            <p className="mt-3 text-[13px] text-ink-2">
              {c.website && <a href={c.website} className="underline" target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, "")}</a>}
              {c.contactEmail && <> · {c.contactEmail}</>}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href={`/espace/evenements/nouveau?communaute=${c.id}`} className="btn-primary btn-sm">+ Événement</Link>
            <Link href={`/espace/communautes/${c.id}/modifier`} className="btn-ghost btn-sm">Modifier</Link>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Événements réalisés" value={fmtNum(stats.eventsDone)} hint={first ? `depuis ${fmtDate(first)}` : undefined} />
        <StatTile label="Participants" value={fmtNum(stats.participants)} />
        <StatTile label="Jeunes 15–35 ans" value={`${pct(stats.youth, stats.participants)} %`} hint={`${fmtNum(stats.youth)} jeunes`} />
        <StatTile label="Femmes" value={`${pct(stats.women, stats.participants)} %`} hint={`${fmtNum(stats.women)} participantes`} />
      </div>

      {first && (
        <Card>
          <CardTitle>Fil de mémoire</CardTitle>
          <div className="px-5 pb-5">
            <MemoryStrip
              events={stats.events.map((e) => ({ id: e.id, title: e.title, startsAt: new Date(e.startsAt).toISOString(), participants: e.participantsTotal, status: e.status, communityId: e.communityId, communityName: e.communityName, color: e.communityColor }))}
              from={new Date(Date.parse(new Date(first).toISOString()) - 20 * 86400000).toISOString()}
              to={stripTo.toISOString()}
              legend={false}
              hrefBase="/espace/evenements/"
              nowISO={now.toISOString()}
            />
          </div>
        </Card>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-3">
          <Card>
            <CardTitle aside={<span className="inline-flex items-center gap-1">🔒 Données personnelles</span>}>Référents</CardTitle>
            {refs.length === 0 ? (
              <p className="px-5 pb-3 text-[14px] text-ink-2">Aucun référent enregistré.</p>
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {refs.map((r) => (
                  <li key={r.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium">
                          {r.fullName} {r.isPrimary && <Badge tone="info">principal</Badge>}
                        </p>
                        <p className="text-[13px] text-ink-2">{r.fonction}</p>
                        <p className="mt-1 text-[13px]">{[r.email, r.phone].filter(Boolean).join(" · ")}</p>
                        <p className="mt-1 text-[12px] text-ink-3">
                          Consentement du {fmtDate(r.consentGivenAt)} — {r.consentSource}. Conservation jusqu&apos;au {fmtDate(r.retentionUntil)}.
                        </p>
                      </div>
                      <form action={deleteReferent}>
                        <input type="hidden" name="id" value={r.id} />
                        <ConfirmButton message="Effacer définitivement les coordonnées de ce référent (droit à l'effacement) ?" className="text-[12px] text-crit-ink underline-offset-2 hover:underline">Effacer</ConfirmButton>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-line pt-3">
              <ReferentForm action={addReferent.bind(null, c.id)} />
            </div>
          </Card>
          {isAdmin && (
            <Card>
              <CardTitle aside="admin">Conventions</CardTitle>
              {convs.length === 0 ? (
                <p className="px-5 pb-4 text-[14px] text-ink-2">Aucune convention.</p>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {convs.map((cv) => (
                    <li key={cv.id}>
                      <Link href={`/espace/conventions/${cv.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-plane">
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium">{cv.reference}</span>
                          <span className="block text-[12px] text-ink-2">jusqu&apos;au {fmtDate(cv.endsOn)}</span>
                        </span>
                        <Badge tone={cv.state === "active" ? "good" : cv.state === "a_renouveler" ? "warn" : cv.state === "expiree" ? "crit" : "neutral"}>{STATE_LABEL[cv.state]}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
        <Card>
          <CardTitle aside={`${events.length} au total`}>Historique des événements</CardTitle>
          <ul className="divide-y divide-line border-t border-line">
            {events.slice(0, 30).map((e) => (
              <li key={e.id}>
                <Link href={`/espace/evenements/${e.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-plane">
                  <span className="w-14 shrink-0 text-[12px] text-ink-2">{fmtDateShort(e.startsAt)} {new Date(e.startsAt).getUTCFullYear().toString().slice(2)}</span>
                  <span className="min-w-0 flex-1 truncate text-[14px]">{e.title}</span>
                  <span className="hidden text-[12px] text-ink-3 sm:inline">{EVENT_TYPES[e.type]}</span>
                  {e.status === "realise" ? (
                    <span className="tnum w-10 text-right text-[13px] font-semibold">{e.participantsTotal}</span>
                  ) : (
                    <Badge tone={e.status === "annule" ? "crit" : "info"}>{EVENT_STATUS[e.status]}</Badge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
