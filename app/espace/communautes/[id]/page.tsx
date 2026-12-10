import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCommunityAccess } from "@/lib/authz";
import { getCommunity, listReferents, getStats, getStatsCompared } from "@/lib/data";
import { listConventions, conventionSummary, currentConvention } from "@/lib/conventions";
import { retentionState } from "@/lib/todo";
import { delta } from "@/lib/impact";
import { addReferent, deleteReferent, renewReferentConsent } from "@/lib/actions/communities";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ReferentForm, RenewConsentForm } from "@/components/ReferentForm";
import { Card, CardTitle, Badge, BackLink } from "@/components/ui";
import { fmtNum, fmtDate, pct, COMMUNITY_STATUS, EVENT_TYPES, EVENT_STATUS } from "@/lib/format";

const TZ = "Africa/Lome";
const dayNum = new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: TZ });
const monShort = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: TZ });
const dayMon = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: TZ });
const numeric = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ });
const YEAR = 365 * 86_400_000;

/** Coordonnées masquées à l'écran (projection, regard par-dessus l'épaule) ; le détail s'ouvre au clic. */
const maskEmail = (e: string) => `${e.split("@")[0].slice(0, 3)}@…`;
const maskPhone = (p: string) => `${p.replace(/\s+/g, " ").slice(0, 6)}…`;

export default async function CommunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireCommunityAccess(id);
  const c = await getCommunity(id);
  if (!c) notFound();
  const isAdmin = u.role === "admin";
  const now = new Date();
  const [refs, all, { cur, prev }, convs] = await Promise.all([
    listReferents(id),
    getStats({ communityId: id }),
    getStatsCompared({ communityId: id, from: new Date(now.getTime() - YEAR), to: now }),
    isAdmin ? listConventions().then((l) => l.filter((x) => x.communityId === id)) : Promise.resolve([]),
  ]);
  const past = all.events.filter((e) => new Date(e.startsAt) <= now).reverse();
  const next = all.events.find((e) => e.status === "planifie" && new Date(e.startsAt) > now);
  const conv = currentConvention(convs);
  const convLine = conv ? conventionSummary(conv) : null;
  const d = delta(cur.participants, prev.participants);
  const themes = c.themes.split(",").map((t) => t.trim()).filter(Boolean);
  const statusTone = c.status === "active" ? "good" : c.status === "en_veille" ? "warn" : "neutral";

  return (
    <div className="rise space-y-5">
      {isAdmin && <BackLink href="/espace/communautes">Communautés</BackLink>}
      <div className="h-1 rounded-full" style={{ background: c.color }} aria-hidden />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="kicker flex flex-wrap items-center gap-x-2 gap-y-1">
            {[c.quartier, c.foundedYear && `depuis ${c.foundedYear}`].filter(Boolean).join(" · ")}
            <span aria-hidden>·</span>
            <Badge tone={statusTone}>{COMMUNITY_STATUS[c.status]}</Badge>
            <span aria-hidden>·</span>
            {c.isPublic ? "publique" : "non publiée"}
          </p>
          <h1 className="serif mt-1 text-[34px] leading-tight sm:text-[40px]">{c.name}</h1>
          {c.description && <p className="mt-1 max-w-3xl text-[15px] leading-relaxed text-ink-2">{c.description}</p>}
          {(c.website || c.contactEmail) && (
            <p className="mt-1 text-[13px] text-ink-3">
              {c.website && <a href={c.website} className="underline underline-offset-2" target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, "")}</a>}
              {c.website && c.contactEmail && " · "}
              {c.contactEmail}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href={`/espace/evenements/nouveau?communaute=${c.id}`} className="btn-primary btn-sm">+ Événement</Link>
          <Link href={`/espace/communautes/${c.id}/modifier`} className="btn-ghost btn-sm">Modifier</Link>
          {c.isPublic && c.status !== "archivee" && (
            <Link href={`/communautes/${c.slug}`} className="btn-ghost btn-sm" target="_blank">Page publique ↗</Link>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {isAdmin ? (
          <Link href={conv ? `/espace/conventions/${conv.id}` : "/espace/conventions/nouvelle"} className="card px-4 py-3.5 hover:border-line-2">
            <p className="text-[13px] text-ink-2">Convention</p>
            {conv && convLine ? (
              <>
                <p className="serif mt-1 truncate text-[22px] leading-tight">{conv.reference}</p>
                <p className="mt-1.5"><Badge tone={convLine.tone} wrap>{convLine.text}</Badge></p>
              </>
            ) : (
              <p className="mt-1 text-[14px] text-ink-2">Aucune convention · en créer une →</p>
            )}
          </Link>
        ) : (
          <div className="card px-4 py-3.5">
            <p className="text-[13px] text-ink-2">Événements réalisés</p>
            <p className="serif mt-1 text-[32px] leading-none">{fmtNum(all.eventsDone)}</p>
            {all.events[0] && <p className="mt-1.5 text-[12px] text-ink-3">depuis {fmtDate(all.events[0].startsAt)}</p>}
          </div>
        )}
        <div className="card px-4 py-3.5">
          <p className="text-[13px] text-ink-2">Participants 12 mois</p>
          <p className="serif mt-1 text-[32px] leading-none">{fmtNum(cur.participants)}</p>
          <p className="mt-1.5 text-[12px] text-ink-3">
            {d.pct !== null && (
              <span className={d.pct >= 0 ? "font-semibold text-good" : "font-semibold text-crit"}>
                {d.pct >= 0 ? "+" : "−"}{Math.abs(d.pct)} %
              </span>
            )}
            {d.pct !== null && " · "}
            {cur.eventsDone} événement{cur.eventsDone > 1 ? "s" : ""}
          </p>
        </div>
        <div className="card px-4 py-3.5">
          <p className="text-[13px] text-ink-2">Jeunes · Femmes</p>
          <p className="serif mt-1 text-[32px] leading-none">
            {pct(cur.youth, cur.participants)} % · {pct(cur.women, cur.participants)} %
          </p>
          <p className="mt-1.5 text-[12px] text-ink-3">sur {fmtNum(cur.participants)} · 12 mois</p>
        </div>
        <div className="card px-4 py-3.5">
          <p className="text-[13px] text-ink-2">Prochain événement</p>
          {next ? (
            <Link href={`/espace/evenements/${next.id}`} className="group block">
              <p className="serif mt-1 text-[32px] leading-none">{dayMon.format(new Date(next.startsAt))}</p>
              <p className="mt-1.5 truncate text-[12px] text-ink-3 group-hover:underline">{next.title}</p>
            </Link>
          ) : (
            <>
              <p className="serif mt-1 text-[32px] leading-none text-ink-3">—</p>
              <Link href={`/espace/evenements/nouveau?communaute=${c.id}`} className="mt-1.5 block text-[12px] text-ink-3 underline underline-offset-2">Programmer</Link>
            </>
          )}
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="min-w-0">
          <CardTitle
            aside={
              <Link href={`/espace/evenements?communaute=${c.id}`} className="text-[13px] text-ink-2 hover:text-ink">
                {all.eventsDone} événement{all.eventsDone > 1 ? "s" : ""} →
              </Link>
            }
          >
            Historique
          </CardTitle>
          {past.length === 0 ? (
            <p className="px-5 pb-5 text-[14px] text-ink-2">Aucun événement passé pour l&apos;instant.</p>
          ) : (
            <ul className="pb-2">
              {past.slice(0, 8).map((e) => {
                const at = new Date(e.startsAt);
                return (
                  <li key={e.id}>
                    <Link href={`/espace/evenements/${e.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-plane">
                      <span className="w-10 shrink-0 text-center">
                        <span className="serif block text-[24px] leading-none">{dayNum.format(at)}</span>
                        <span className="mt-1 block text-[10.5px] uppercase tracking-wider text-ink-3">{monShort.format(at).replace(".", "")}</span>
                      </span>
                      <span className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-[14.5px] font-semibold leading-snug">{e.title}</span>
                        <span className="block truncate text-[12.5px] text-ink-2">{[EVENT_TYPES[e.type], e.venue].filter(Boolean).join(" · ")}</span>
                      </span>
                      {e.status === "realise" ? (
                        <span className="shrink-0 text-right">
                          <span className="serif tnum block text-[22px] leading-none">{e.retained.total}</span>
                          <span className="text-[11px] text-ink-3">participants</span>
                        </span>
                      ) : (
                        <Badge tone={e.status === "annule" ? "crit" : "warn"}>{e.status === "annule" ? EVENT_STATUS.annule : "à clôturer"}</Badge>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="min-w-0 space-y-4">
          <Card>
            <div id="referents" className="scroll-mt-20">
              <CardTitle aside={<span className="text-[12px] text-ink-3">données personnelles</span>}>Référents</CardTitle>
            </div>
            {refs.length === 0 ? (
              <p className="px-5 pb-3 text-[14px] text-ink-2">Aucun référent enregistré.</p>
            ) : (
              <ul className="divide-y divide-line px-5">
                {refs.map((r) => {
                  const st = retentionState(r.retentionUntil, now);
                  const masked = [r.email && maskEmail(r.email), r.phone && maskPhone(r.phone)].filter(Boolean).join(" · ");
                  return (
                    <li key={r.id} className="py-3">
                      <p className="text-[14.5px]">
                        <span className="font-semibold">{r.fullName}</span>
                        <span className="text-ink-2"> · {r.fonction}</span>
                        {r.isPrimary && <span className="ml-2 align-middle"><Badge tone="info">principal</Badge></span>}
                      </p>
                      {masked && (
                        <details className="mt-0.5 text-[13px] text-ink-2">
                          <summary className="cursor-pointer select-none">
                            {masked} <span className="text-ink-3 underline underline-offset-2">afficher</span>
                          </summary>
                          <p className="mt-1 break-all text-ink">{[r.email, r.phone].filter(Boolean).join(" · ")}</p>
                        </details>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {st === null ? (
                          <Badge tone="good" wrap>consentement {numeric.format(r.consentGivenAt)} · {r.consentSource}</Badge>
                        ) : (
                          <Badge tone="warn" wrap>
                            {st === "echue" ? `conservation échue le ${fmtDate(r.retentionUntil)}` : `conservation jusqu'au ${fmtDate(r.retentionUntil)}`}
                          </Badge>
                        )}
                        <form action={deleteReferent}>
                          <input type="hidden" name="id" value={r.id} />
                          <ConfirmButton
                            message="Effacer définitivement les coordonnées de ce référent (droit à l'effacement) ?"
                            className="rounded-lg border border-[#efb8b3] px-2.5 py-1 text-[12.5px] font-semibold text-crit-ink hover:bg-crit-soft"
                          >
                            Effacer
                          </ConfirmButton>
                        </form>
                      </div>
                      {st === null ? (
                        <p className="mt-1 text-[12px] text-ink-3">à revoir avant le {fmtDate(r.retentionUntil)}</p>
                      ) : (
                        <RenewConsentForm referentId={r.id} action={renewReferentConsent} />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="border-t border-line px-5 py-2.5 text-[12px] text-ink-3">Jamais publiés, jamais transmis à l&apos;IA ni à Notion.</p>
            <ReferentForm action={addReferent.bind(null, c.id)} />
          </Card>

          {themes.length > 0 && (
            <Card>
              <CardTitle>Thèmes</CardTitle>
              <div className="flex flex-wrap gap-2 px-5 pb-5">
                {themes.map((t) => (
                  <span key={t} className="rounded-full border border-line-2 px-3 py-1 text-[13px] font-medium text-ink-2">{t}</span>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
