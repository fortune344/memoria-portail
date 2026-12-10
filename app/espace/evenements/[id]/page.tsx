import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/lib/authz";
import { db, ensureDb } from "@/lib/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getEvent } from "@/lib/data";
import { closeCheckin, deleteEvent, openCheckin, regenerateCheckinToken, saveCounts, saveReport } from "@/lib/actions/events";
import { retryEventArchive } from "@/lib/actions/notion";
import { notionStatus } from "@/lib/notion";
import { parseTab } from "@/lib/events-view";
import { eventCheckinState } from "@/lib/checkin";
import { LiveCount } from "@/components/LiveCount";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CountsForm, ReportEditor } from "@/components/EventPanels";
import { Tabs } from "@/components/Tabs";
import { renderMarkdown } from "@/lib/markdown";
import { Card, CardTitle, Badge, BackLink, SourceBadge } from "@/components/ui";
import { EVENT_TYPES, EVENT_STATUS, fmtDateLong, fmtTime, fmtDateTime, pct } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Contrôle d'accès d'abord : hors périmètre, l'onglet ne doit pas révéler le titre (ni l'existence) de l'événement.
  await requireEventAccess(id);
  await ensureDb();
  const [e] = await db.select({ title: events.title }).from(events).where(eq(events.id, id)).limit(1);
  return { title: e?.title ?? "Événement" };
}

const TONE = { realise: "good", annule: "crit", planifie: "info" } as const;
const QR_LABEL = { ouverte: "ouverte", pas_encore: "pas encore ouverte", fermee: "fermée" } as const;

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ onglet?: string; edition?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const u = await requireEventAccess(id); // avant toute lecture complète
  const [e, notion] = await Promise.all([getEvent(id), notionStatus()]);
  if (!e) notFound();

  const start = new Date(e.startsAt);
  const end = e.endsAt ? new Date(e.endsAt) : null;
  const tab = parseTab(sp.onglet, start);
  const base = `/espace/evenements/${e.id}`;
  const missingReport = e.status === "realise" && !e.report?.trim();
  const editing = sp.edition === "1" || !e.report?.trim();
  const qrState = eventCheckinState(e);

  return (
    <div className="rise max-w-5xl">
      <BackLink href="/espace/evenements">Événements</BackLink>
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="kicker mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: e.communityColor }} aria-hidden />
            <Link href={`/espace/communautes/${e.communityId}`} className="hover:text-ink">{e.communityName}</Link>
            <span aria-hidden>·</span> {EVENT_TYPES[e.type]}
            <Badge tone={TONE[e.status as keyof typeof TONE] ?? "neutral"}>{EVENT_STATUS[e.status]}</Badge>
            {!e.isPublic && <Badge>Non public</Badge>}
          </p>
          <h1 className="display text-[30px] leading-[1.08] sm:text-[36px]">{e.title}</h1>
          <p className="mt-1.5 text-[14.5px] text-ink-2">
            {fmtDateLong(start)} · {fmtTime(start)}
            {end && `–${fmtTime(end)}`} · {e.venue}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href={`${base}/modifier`} className="btn-ghost btn-sm">Modifier</Link>
          <form action={deleteEvent}>
            <input type="hidden" name="id" value={e.id} />
            <ConfirmButton message="Supprimer définitivement cet événement, ses présences et son compte rendu ?" className="btn-danger btn-sm">
              Supprimer
            </ConfirmButton>
          </form>
        </div>
      </header>

      <Tabs
        current={tab}
        tabs={[
          { key: "avant", label: "Avant", href: `${base}?onglet=avant`, hint: e.status === "planifie" ? "annonce" : undefined },
          { key: "jour-j", label: "Jour J", href: `${base}?onglet=jour-j`, hint: e.checkins.total ? `${e.checkins.total} présent${e.checkins.total > 1 ? "s" : ""}` : undefined },
          { key: "apres", label: "Après", href: `${base}?onglet=apres`, hint: missingReport ? "▲ compte rendu à rédiger" : undefined },
        ]}
      />

      {tab === "avant" && (
        <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardTitle aside={<Link href={`${base}/modifier`} className="hover:text-ink">Modifier</Link>}>Informations</CardTitle>
            <dl className="grid gap-x-6 gap-y-4 px-5 pb-5 sm:grid-cols-2">
              <Info label="Format">{EVENT_TYPES[e.type]}</Info>
              <Info label="Statut">{EVENT_STATUS[e.status]}</Info>
              <Info label="Date">{fmtDateLong(start)}</Info>
              <Info label="Horaires">{fmtTime(start)}{end ? `–${fmtTime(end)}` : ""}</Info>
              <Info label="Lieu">{e.venue}</Info>
              <Info label="Visibilité">{e.isPublic ? "Affiché sur le portail public" : "Interne (non publié)"}</Info>
              <div className="sm:col-span-2">
                <Info label="Résumé public">{e.summary || <span className="text-ink-3">Pas encore de résumé.</span>}</Info>
              </div>
            </dl>
          </Card>
          <Card>
            <CardTitle>Prochaine étape</CardTitle>
            <div className="space-y-3 px-5 pb-5 text-[14px] text-ink-2">
              {e.status === "planifie" ? (
                <p>Le jour de l&apos;événement, ouvrez l&apos;onglet « Jour J » : la présence se compte par QR, sans liste nominative.</p>
              ) : missingReport ? (
                <p>L&apos;événement est réalisé : il reste le compte rendu, dans l&apos;onglet « Après ».</p>
              ) : (
                <p>Cet événement est documenté : chiffres et compte rendu sont dans l&apos;onglet « Après ».</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Link href={`${base}?onglet=${e.status === "planifie" ? "jour-j" : "apres"}`} className="btn-ghost btn-sm">
                  {e.status === "planifie" ? "Aller au Jour J" : "Aller à « Après »"}
                </Link>
                {e.status === "planifie" &&
                  (e.checkinToken ? (
                    <Link href={`${base}/affiche`} className="btn-ghost btn-sm">Imprimer l&apos;affiche QR</Link>
                  ) : (
                    <form action={regenerateCheckinToken}>
                      <input type="hidden" name="id" value={e.id} />
                      <button className="btn-ghost btn-sm">Créer le QR et l&apos;affiche</button>
                    </form>
                  ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "jour-j" && (
        <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardTitle aside="si le QR n'a pas servi">Saisie manuelle des chiffres</CardTitle>
            <div className="px-5 pb-5">
              <CountsForm
                action={saveCounts.bind(null, e.id)}
                initial={{ total: e.participantsTotal, youth: e.participantsYouth, women: e.participantsWomen }}
                measured={e.checkins.total}
              />
            </div>
          </Card>
          <Card className="order-first">
            <CardTitle aside={<Badge tone={qrState === "ouverte" ? "good" : qrState === "fermee" ? "crit" : "warn"}>{QR_LABEL[qrState]}</Badge>}>Présence par QR</CardTitle>
            <div className="space-y-4 px-5 pb-5">
              <div className="flex items-end gap-4">
                <LiveCount eventId={e.id} initialCount={e.checkins.total} initialState={qrState} size="md" />
              </div>
              <p className="text-[13.5px] text-ink-2">
                {qrState === "pas_encore"
                  ? `S'ouvre automatiquement le ${fmtDateLong(new Date(start.getTime() - 2 * 3600e3)).toLowerCase()} à ${fmtTime(new Date(start.getTime() - 2 * 3600e3))}, 2 h avant le début. Vous pouvez l'ouvrir dès maintenant.`
                  : qrState === "ouverte"
                    ? "Les participants scannent le QR et répondent à deux questions anonymes (âge, genre)."
                    : "Plus aucune réponse n'est acceptée. Rouvrez si des participants n'ont pas encore scanné."}
              </p>
              {e.checkinToken ? (
                <div className="flex flex-wrap gap-2">
                  <Link href={`${base}/jour-j`} className="btn-accent btn-sm">Projeter le QR</Link>
                  <Link href={`${base}/affiche`} className="btn-ghost btn-sm">Imprimer l&apos;affiche</Link>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                {qrState === "ouverte" ? (
                  <form action={closeCheckin}>
                    <input type="hidden" name="id" value={e.id} />
                    <button className="btn-ghost btn-sm">Fermer la présence</button>
                  </form>
                ) : (
                  <form action={openCheckin}>
                    <input type="hidden" name="id" value={e.id} />
                    <button className="btn-primary btn-sm">{qrState === "fermee" ? "Rouvrir la présence" : "Ouvrir la présence"}</button>
                  </form>
                )}
                <form action={regenerateCheckinToken}>
                  <input type="hidden" name="id" value={e.id} />
                  {e.checkinToken ? (
                    <ConfirmButton message="Créer un nouveau QR ? L'ancien, y compris sur les affiches déjà imprimées, ne fonctionnera plus." className="btn-ghost btn-sm">
                      Régénérer le QR
                    </ConfirmButton>
                  ) : (
                    <button className="btn-ghost btn-sm">Créer le QR (sans ouvrir)</button>
                  )}
                </form>
              </div>
              <p className="text-[12px] text-ink-3">Aucun nom, aucune adresse IP : seulement une tranche d&apos;âge et un genre par présence.</p>
            </div>
          </Card>
        </div>
      )}

      {tab === "apres" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <CountTile label="Participants" value={e.retained.total} sub={<SourceBadge source={e.retained.source} measured={e.retained.source === "declare" ? e.checkins.total : undefined} />} />
            <CountTile label="Jeunes 15–35 ans" value={e.retained.youth} sub={`${pct(e.retained.youth, e.retained.total)} % des participants`} />
            <CountTile label="Femmes" value={e.retained.women} sub={`${pct(e.retained.women, e.retained.total)} % des participants`} />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[1.7fr_1fr]">
            <Card>
              <CardTitle
                aside={
                  e.report?.trim() && !editing ? (
                    <span className="flex items-center gap-3">
                      {e.reportByAi && <Badge tone="info">rédigé avec l&apos;IA, relu</Badge>}
                      <Link href={`${base}?onglet=apres&edition=1`} className="hover:text-ink">Modifier</Link>
                    </span>
                  ) : undefined
                }
              >
                Compte rendu
              </CardTitle>
              <div className="px-5 pb-5">
                {editing ? (
                  <ReportEditor
                    action={saveReport.bind(null, e.id)}
                    initial={e.report ?? ""}
                    context={{
                      communityId: e.communityId,
                      title: e.title,
                      type: e.type,
                      date: start.toISOString().slice(0, 10),
                      venue: e.venue,
                      participantsTotal: e.retained.total,
                      participantsYouth: e.retained.youth,
                      participantsWomen: e.retained.women,
                    }}
                  />
                ) : (
                  <div className="prose-memoria" dangerouslySetInnerHTML={{ __html: renderMarkdown(e.report ?? "") }} />
                )}
              </div>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardTitle aside="mesuré · déclaré">Origine des chiffres</CardTitle>
                <table className="mx-5 mb-4 w-[calc(100%-2.5rem)] text-[14px]">
                  <thead>
                    <tr className="text-left text-[12px] text-ink-3">
                      <th className="py-1.5 font-semibold" scope="col"></th>
                      <th className="py-1.5 text-right font-semibold" scope="col">QR</th>
                      <th className="py-1.5 text-right font-semibold" scope="col">Déclaré</th>
                      <th className="py-1.5 text-right font-semibold" scope="col">Retenu</th>
                    </tr>
                  </thead>
                  <tbody className="tnum">
                    {(
                      [
                        ["Total", e.checkins.total, e.participantsTotal, e.retained.total],
                        ["Jeunes", e.checkins.youth, e.participantsYouth, e.retained.youth],
                        ["Femmes", e.checkins.women, e.participantsWomen, e.retained.women],
                      ] as const
                    ).map(([k, q, d, r]) => (
                      <tr key={k} className="border-t border-line">
                        <th scope="row" className="py-2 text-left font-normal text-ink-2">{k}</th>
                        <td className="py-2 text-right">{q}</td>
                        <td className="py-2 text-right">{d}</td>
                        <td className="py-2 text-right font-semibold">{r}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="px-5 pb-5 text-[12.5px] text-ink-3">
                  Mémoria retient le plus grand des deux totaux : le QR est un plancher, certains participants ne scannent pas.{" "}
                  <Link href={`${base}?onglet=jour-j`} className="underline">Corriger les chiffres déclarés</Link>
                </p>
              </Card>
              <Card>
                <CardTitle>Archivage Notion</CardTitle>
                <div className="px-5 pb-5 text-[14px] text-ink-2">
                  {!notion.token ? (
                    <p>
                      Notion non branché : la fiche reste archivée ici, et l&apos;export CSV ou Markdown fonctionne sans Notion.
                      {u.role === "admin" && (
                        <>
                          {" "}
                          <Link href="/espace/notion" className="underline">Brancher Notion</Link>
                        </>
                      )}
                    </p>
                  ) : e.notionError ? (
                    <>
                      <p className="text-crit">▲ À réessayer : {e.notionError}</p>
                      <form action={retryEventArchive} className="mt-3">
                        <input type="hidden" name="id" value={e.id} />
                        <button className="btn-ghost btn-sm">Réessayer l&apos;archivage</button>
                      </form>
                    </>
                  ) : e.status === "annule" ? (
                    <p>{e.notionSyncedAt ? `Annulé : retiré de Notion le ${fmtDateTime(e.notionSyncedAt)}.` : "Annulé : pas d'archive dans Notion."}</p>
                  ) : e.notionPageId && e.notionSyncedAt ? (
                    <p>
                      <span className="text-good">●</span> Archivé dans Notion le {fmtDateTime(e.notionSyncedAt)}.
                    </p>
                  ) : !notion.prepared ? (
                    <p>
                      Notion est branché mais pas encore préparé.
                      {u.role === "admin" && (
                        <>
                          {" "}
                          <Link href="/espace/notion" className="underline">Préparer l&apos;espace Notion</Link>
                        </>
                      )}
                    </p>
                  ) : (
                    <p>Pas encore archivé : la fiche part dans Notion dès que l&apos;événement est réalisé et que son compte rendu est enregistré.</p>
                  )}
                </div>
              </Card>
              <Card>
                <CardTitle>Historique</CardTitle>
                <p className="px-5 pb-5 text-[13px] text-ink-2">
                  Créé le {fmtDateTime(e.createdAt)} · modifié le {fmtDateTime(e.updatedAt)}
                  {e.reportByAi && " · compte rendu rédigé avec l'IA et relu"}
                </p>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-semibold text-ink-3">{label}</dt>
      <dd className="mt-0.5 text-[14.5px]">{children}</dd>
    </div>
  );
}

function CountTile({ label, value, sub }: { label: string; value: number; sub: React.ReactNode }) {
  return (
    <div className="card px-4 py-3.5">
      <p className="text-[13px] text-ink-2">{label}</p>
      <p className="display tnum my-1 text-[34px] leading-none">{value}</p>
      <div className="text-[12px] text-ink-3">{sub}</div>
    </div>
  );
}
