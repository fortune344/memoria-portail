import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { getStats, getStatsCompared, listEvents, getCommunity } from "@/lib/data";
import { todosForRequest } from "@/lib/todo-data";
import type { TodoItem } from "@/lib/todo";
import { delta } from "@/lib/impact";
import { fmtNum, pct } from "@/lib/format";
import { Card, CardTitle, Empty } from "@/components/ui";
import { Kpi } from "@/components/Kpi";
import { MemoryStrip } from "@/components/charts";

export const metadata = { title: "Aujourd'hui" };

const DAY = 86_400_000;

const MARK: Record<TodoItem["kind"], { cls: string; sym: string; label: string }> = {
  convention_expiree: { cls: "bg-crit-soft text-crit", sym: "!", label: "Urgent" },
  preavis: { cls: "bg-warn-soft text-warn", sym: "▲", label: "Échéance" },
  a_cloturer: { cls: "bg-warn-soft text-warn", sym: "▲", label: "À clôturer" },
  cr_manquant: { cls: "bg-accent-soft text-accent", sym: "✎", label: "À rédiger" },
  notion_echec: { cls: "bg-crit-soft text-crit", sym: "↻", label: "Notion" },
  conservation: { cls: "bg-accent-soft text-accent", sym: "◷", label: "Données" },
};

const WORDS = ["Aucune chose", "Une chose", "Deux choses", "Trois choses", "Quatre choses", "Cinq choses", "Six choses", "Sept choses"];

export default async function Today({ searchParams }: { searchParams: Promise<{ bienvenue?: string }> }) {
  const u = await requireUser();
  const { bienvenue } = await searchParams;
  const isAdmin = u.role === "admin";
  const communityId = isAdmin ? undefined : (u.communityId ?? "∅");
  const community = !isAdmin && u.communityId ? await getCommunity(u.communityId) : null;

  const now = new Date();
  const from = new Date(now.getTime() - 91 * DAY);
  const stripFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const stripTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1));

  const [items, { cur, prev }, year, upcoming] = await Promise.all([
    todosForRequest(u),
    getStatsCompared({ communityId, from, to: now }),
    getStats({ communityId, from: stripFrom, to: now }),
    listEvents({ communityId, from: now, status: "planifie", order: "asc", limit: 4 }),
  ]);
  const strip = year.events.concat(await listEvents({ communityId, from: now, to: stripTo, order: "asc" }));

  const youthShare = pct(cur.youth, cur.participants);
  const womenShare = pct(cur.women, cur.participants);
  const firstName = u.name.replace("(démo)", "").trim().split(" ")[0];
  const subtitle =
    items.length === 0
      ? "Rien n'attend votre décision aujourd'hui."
      : `${items.length < WORDS.length ? WORDS[items.length] : `${items.length} choses`} ${items.length > 1 ? "attendent" : "attend"} votre décision.`;
  const qs = (o: Record<string, string>) => `?${new URLSearchParams(o).toString()}`;
  const periodQs = { du: from.toISOString().slice(0, 10), au: now.toISOString().slice(0, 10) };

  return (
    <div className="rise space-y-6">
      {bienvenue && (
        <p role="status" className="rounded-lg border border-good/30 bg-good/10 p-3 text-[14px] text-good-ink">
          Mot de passe enregistré. Bienvenue dans Mémoria : il servira à vos prochaines connexions.
        </p>
      )}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="kicker">
            {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lome" }).format(now)}
          </p>
          <h1 className="serif mt-1 text-[34px] leading-none sm:text-[40px]">Bonjour, {firstName}.</h1>
          <p className="mt-2 text-[15px] text-ink-2">
            {subtitle}
            {!isAdmin && community && <span className="text-ink-3"> · {community.name}</span>}
          </p>
        </div>
        <Link href="/espace/evenements/nouveau" className="btn-primary self-start sm:self-auto">
          + Nouvel événement
        </Link>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardTitle aside="trié par urgence">À traiter</CardTitle>
          {items.length === 0 ? (
            <div className="px-5 pb-5">
              <Empty title="Rien à traiter">
                {upcoming[0] ? (
                  <>
                    Prochain événement : <Link className="underline" href={`/espace/evenements/${upcoming[0].id}`}>{upcoming[0].title}</Link>, le{" "}
                    {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(upcoming[0].startsAt))}.
                  </>
                ) : (
                  "Aucun événement planifié pour l'instant."
                )}
              </Empty>
            </div>
          ) : (
            <ul>
              {items.slice(0, 8).map((t) => (
                <li key={`${t.kind}-${t.href}`} className="grid grid-cols-[28px_1fr] items-center gap-x-3 gap-y-2 border-t border-line px-4 py-3 sm:grid-cols-[28px_1fr_auto] sm:px-5">
                  <span className={`grid h-7 w-7 place-items-center rounded-lg text-[12px] font-bold ${MARK[t.kind].cls}`} title={MARK[t.kind].label} aria-label={MARK[t.kind].label}>
                    {MARK[t.kind].sym}
                  </span>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-[14.5px] font-semibold sm:truncate">{t.title}</p>
                    <p className="text-[13px] text-ink-2">{t.reason}</p>
                  </div>
                  <Link href={t.href} className="btn-ghost btn-sm col-start-2 justify-self-start sm:col-start-3">
                    {t.cta}
                  </Link>
                </li>
              ))}
              {items.length > 8 && <li className="border-t border-line px-5 py-3 text-[13px] text-ink-3">et {items.length - 8} autres…</li>}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle aside={<Link href="/espace/evenements?statut=planifie" className="hover:text-ink">Tout l&apos;agenda →</Link>}>Agenda</CardTitle>
          {upcoming.length === 0 ? (
            <p className="px-5 pb-5 text-[14px] text-ink-2">Aucun événement planifié.</p>
          ) : (
            <ul className="pb-2">
              {upcoming.map((e) => {
                const d = new Date(e.startsAt);
                return (
                  <li key={e.id}>
                    <Link href={`/espace/evenements/${e.id}`} className="grid grid-cols-[40px_4px_1fr] items-center gap-3 px-5 py-2.5 hover:bg-plane">
                      <span className="text-center leading-none">
                        <span className="serif block text-[24px]">{d.getUTCDate()}</span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                          {new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(d).replace(".", "")}
                        </span>
                      </span>
                      <span className="h-10 w-[4px] rounded-full" style={{ background: e.communityColor }} aria-hidden />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold">{e.title}</span>
                        <span className="block truncate text-[12.5px] text-ink-2">
                          {e.communityAcronym ?? e.communityName} · {e.venue.replace("IFT — ", "")} · {d.toISOString().slice(11, 16)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <section>
        <p className="kicker mb-3">Vue d&apos;ensemble · 3 derniers mois{!isAdmin && community ? ` · ${community.name}` : ""}</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <Kpi
              big
              label="Participants"
              value={fmtNum(cur.participants)}
              delta={delta(cur.participants, prev.participants)}
              note={`${cur.eventsDone} événements réalisés · ${cur.activeCommunities} communauté${cur.activeCommunities > 1 ? "s" : ""} active${cur.activeCommunities > 1 ? "s" : ""}`}
              spark={year.months.map((m) => m.participants)}
              href={`/espace/impact${qs(periodQs)}`}
            />
          </div>
          <Kpi label="Jeunes 15–35 ans" value={`${youthShare} %`} points={youthShare - pct(prev.youth, prev.participants)} note={`${fmtNum(cur.youth)} participants`} />
          <Kpi label="Femmes" value={`${womenShare} %`} points={womenShare - pct(prev.women, prev.participants)} note={`${fmtNum(cur.women)} participantes`} />
          <div className="col-span-2 lg:col-span-1">
            <Kpi
              label="Mesurés par QR"
              value={`${cur.measuredShare} %`}
              points={cur.measuredShare - prev.measuredShare}
              note="des participants comptés à l'entrée ; le reste est déclaré"
            />
          </div>
        </div>
      </section>

      <Card>
        <CardTitle aside={<Link href="/espace/impact" className="hover:text-ink">Impact &amp; bilans →</Link>}>Le fil de mémoire</CardTitle>
        <p className="px-5 pb-2 text-[13px] text-ink-2 sm:hidden">Faites glisser pour parcourir les 12 derniers mois.</p>
        <div className="overflow-x-auto px-3 pb-4 sm:px-5">
          <div className="min-w-[680px] sm:min-w-0">
          <MemoryStrip
            events={strip.map((e) => ({
              id: e.id,
              title: e.title,
              startsAt: new Date(e.startsAt).toISOString(),
              participants: e.retained.total,
              status: e.status,
              communityId: e.communityId,
              communityName: e.communityName,
              color: e.communityColor,
            }))}
            from={stripFrom.toISOString()}
            to={stripTo.toISOString()}
            legend={isAdmin}
            hrefBase="/espace/evenements/"
            nowISO={now.toISOString()}
          />
          </div>
        </div>
      </Card>
    </div>
  );
}
