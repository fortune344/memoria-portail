import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { getStats, listEvents, getCommunity } from "@/lib/data";
import { conventionAlerts } from "@/lib/conventions";
import { fmtNum, fmtDate, fmtDateShort, EVENT_TYPES, pct } from "@/lib/format";
import { Card, CardTitle, StatTile, Badge, Dot } from "@/components/ui";
import { MonthlyColumns, ShareMeter, CommunityBars, MemoryStrip } from "@/components/charts";

export const metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const u = await requireUser();
  const isAdmin = u.role === "admin";
  const communityId = isAdmin ? undefined : (u.communityId ?? "∅");
  const community = !isAdmin && u.communityId ? await getCommunity(u.communityId) : null;

  const now = new Date();
  const from12 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const stripFrom = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() - 5, 1));
  const stripTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 1));

  const [stats, strip, upcoming, alerts] = await Promise.all([
    getStats({ communityId, from: from12, to: now }),
    listEvents({ communityId, from: stripFrom, to: stripTo, order: "asc" }),
    listEvents({ communityId, from: now, status: "planifie", order: "asc", limit: 5 }),
    isAdmin ? conventionAlerts() : Promise.resolve([]),
  ]);
  const toReport = stats.events.filter((e) => e.status === "realise" && !e.report).slice(-5).reverse();

  return (
    <div className="rise space-y-5">
      <header className="flex flex-col gap-1">
        <p className="text-[12px] font-semibold uppercase tracking-[.12em] text-ink-3">
          {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lome" }).format(now)}
        </p>
        <h1 className="text-[26px] font-bold tracking-tight sm:text-[30px]">
          Bonjour, {u.name.split(" ")[0].replace("(démo)", "")}
        </h1>
        <p className="text-[15px] text-ink-2">
          {isAdmin ? "Vue d'ensemble des communautés partenaires de l'Institut." : `Activité de ${community?.name ?? "votre communauté"}.`}
        </p>
      </header>

      {(alerts.length > 0 || toReport.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {alerts.length > 0 && (
            <Card className="border-warn/50 bg-[#fffaf0]">
              <div className="p-4">
                <p className="mb-2 flex items-center gap-2 text-[14px] font-semibold">
                  <span aria-hidden className="text-warn-ink">▲</span> {alerts.length} convention{alerts.length > 1 ? "s" : ""} à traiter
                </p>
                <ul className="space-y-1.5">
                  {alerts.slice(0, 4).map((c) => (
                    <li key={c.id}>
                      <Link href={`/espace/conventions/${c.id}`} className="flex items-center justify-between gap-3 text-[14px] hover:underline">
                        <span className="truncate">{c.communityName}</span>
                        <span className="shrink-0 text-[13px] text-ink-2">
                          {c.state === "expiree" ? `expirée depuis ${-c.daysLeft} j` : `échéance dans ${c.daysLeft} j`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          )}
          {toReport.length > 0 && (
            <Card>
              <div className="p-4">
                <p className="mb-2 text-[14px] font-semibold">
                  {stats.missingReports} compte{stats.missingReports > 1 ? "s" : ""} rendu{stats.missingReports > 1 ? "s" : ""} manquant{stats.missingReports > 1 ? "s" : ""}
                </p>
                <ul className="space-y-1.5">
                  {toReport.slice(0, 4).map((e) => (
                    <li key={e.id}>
                      <Link href={`/espace/evenements/${e.id}`} className="flex items-center justify-between gap-3 text-[14px] hover:underline">
                        <span className="flex min-w-0 items-center gap-2"><Dot color={e.communityColor} size={8} /><span className="truncate">{e.title}</span></span>
                        <span className="shrink-0 text-[13px] text-ink-2">{fmtDateShort(e.startsAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[12px] text-ink-3">L&apos;assistant IA rédige un compte rendu à partir de vos notes dictées.</p>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Chiffre clé + indicateurs */}
      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <div className="flex h-full flex-col justify-between gap-6 p-5">
            <div>
              <p className="text-[14px] text-ink-2">Participants sur les 12 derniers mois</p>
              <p className="mt-1 text-[56px] font-bold leading-none tracking-tight">{fmtNum(stats.participants)}</p>
              <p className="mt-2 text-[14px] text-ink-2">
                {stats.eventsDone} événements réalisés · {strip.filter((e) => e.status === "planifie").length} à venir
                {isAdmin && ` · ${stats.activeCommunities} communautés actives`}
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <ShareMeter label="Jeunes (15–35 ans)" part={stats.youth} total={stats.participants} />
              <ShareMeter label="Femmes" part={stats.women} total={stats.participants} color="#6a4ce2" track="#e4defb" />
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Événements réalisés" value={fmtNum(stats.eventsDone)} hint="12 derniers mois" />
          <StatTile
            label="Moyenne par événement"
            value={fmtNum(stats.eventsDone ? Math.round(stats.participants / stats.eventsDone) : 0)}
            hint="participants"
          />
          <StatTile label="Comptes rendus" value={`${stats.reportCoverage} %`} hint={`${stats.missingReports} à rédiger`} />
          <StatTile
            label="Format le plus suivi"
            value={stats.types[0] ? EVENT_TYPES[stats.types[0].type] : "—"}
            hint={stats.types[0] ? `${fmtNum(stats.types[0].participants)} participants` : undefined}
          />
        </div>
      </div>

      <Card>
        <CardTitle aside={<Link href="/espace/evenements" className="hover:underline">Tout l&apos;historique →</Link>}>
          Le fil de mémoire
        </CardTitle>
        <div className="px-5 pb-5">
          <p className="-mt-1 mb-3 text-[13px] text-ink-2">Chaque fil est un événement ; sa hauteur, le nombre de participants. Cliquez pour ouvrir.</p>
          <MemoryStrip
            events={strip.map((e) => ({
              id: e.id,
              title: e.title,
              startsAt: new Date(e.startsAt).toISOString(),
              participants: e.participantsTotal,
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
      </Card>

      <div className="grid items-start gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardTitle aside="participants / mois">Fréquentation</CardTitle>
          <div className="px-3 pb-4 sm:px-5">
            <MonthlyColumns data={stats.months} />
          </div>
        </Card>
        {isAdmin ? (
          <Card>
            <CardTitle aside="12 mois">Participants par communauté</CardTitle>
            <div className="px-5 pb-5">
              <CommunityBars data={stats.communities} />
            </div>
          </Card>
        ) : (
          <Card>
            <CardTitle aside={`${pct(stats.youth, stats.participants)} % de jeunes`}>Par format</CardTitle>
            <ul className="divide-y divide-line px-5 pb-3">
              {stats.types.map((t) => (
                <li key={t.type} className="flex justify-between py-2 text-[14px]">
                  <span>{EVENT_TYPES[t.type]}</span>
                  <span className="text-ink-2"><span className="tnum font-semibold text-ink">{fmtNum(t.participants)}</span> · {t.events} évén.</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <Card>
        <CardTitle aside={<Link href="/espace/evenements/nouveau" className="hover:underline">+ Planifier</Link>}>À venir</CardTitle>
        {upcoming.length === 0 ? (
          <p className="px-5 pb-5 text-[14px] text-ink-2">Aucun événement planifié.</p>
        ) : (
          <ul className="divide-y divide-line">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link href={`/espace/evenements/${e.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-plane">
                  <div className="w-12 shrink-0 text-center">
                    <p className="text-[20px] font-bold leading-none">{new Date(e.startsAt).getUTCDate()}</p>
                    <p className="text-[11px] uppercase text-ink-2">{fmtDateShort(e.startsAt).split(" ")[1]}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{e.title}</p>
                    <p className="flex items-center gap-1.5 truncate text-[13px] text-ink-2">
                      <Dot color={e.communityColor} size={8} /> {e.communityName} · {e.venue}
                    </p>
                  </div>
                  <Badge>{EVENT_TYPES[e.type]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-[12px] text-ink-3">Dernière mise à jour : {fmtDate(now)}.</p>
    </div>
  );
}
