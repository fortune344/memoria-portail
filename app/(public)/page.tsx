import Link from "next/link";
import { getStats, listCommunities, listEvents } from "@/lib/data";
import { MemoryStrip } from "@/components/charts";
import { Badge } from "@/components/ui";
import { fmtNum, fmtDateShort, fmtTime, pct, EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const now = new Date();
  const stripFrom = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() - 10, 1));
  const stripTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1));
  const [stats, comms, upcoming, strip] = await Promise.all([
    getStats({ publicOnly: true, to: now }),
    listCommunities({ publicOnly: true }),
    listEvents({ publicOnly: true, from: now, status: "planifie", order: "asc", limit: 6 }),
    listEvents({ publicOnly: true, from: stripFrom, to: stripTo, order: "asc" }),
  ]);
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6 sm:pt-20">
          <p className="rise text-[12px] font-semibold uppercase tracking-[.18em] text-white/50">Institut français du Togo · Lomé</p>
          <h1 className="rise mt-3 max-w-4xl text-[40px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[68px]">
            La mémoire vivante des communautés tech de Lomé.
          </h1>
          <p className="rise mt-5 max-w-2xl text-[17px] leading-relaxed text-white/70">
            Ateliers, meetups, hackathons, formations : chaque événement accueilli à l&apos;Institut est archivé, mesuré et raconté.
          </p>
          <div className="rise mt-10 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
            {[
              [fmtNum(stats.participants), "participants"],
              [fmtNum(stats.eventsDone), "événements"],
              [`${pct(stats.youth, stats.participants)} %`, "de jeunes 15–35 ans"],
              [String(comms.length), "communautés partenaires"],
            ].map(([v, l]) => (
              <div key={l} className="border-l border-white/20 pl-4">
                <p className="text-[34px] font-bold leading-none tracking-tight sm:text-[44px]">{v}</p>
                <p className="mt-1.5 text-[13px] text-white/60">{l}</p>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <MemoryStrip
              dark
              height={170}
              nowISO={now.toISOString()}
              from={stripFrom.toISOString()}
              to={stripTo.toISOString()}
              events={strip.map((e) => ({ id: e.id, title: e.title, startsAt: new Date(e.startsAt).toISOString(), participants: e.participantsTotal, status: e.status, communityId: e.communityId, communityName: e.communityName, color: e.communityColor }))}
            />
            <p className="mt-4 text-[12px] text-white/45">Chaque fil est un événement ; sa hauteur, le nombre de participants. Survolez, ou cliquez sur une communauté pour l&apos;isoler.</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/vitrine" className="btn bg-white text-ink hover:bg-white/90">Explorer la vitrine 3D →</Link>
            <Link href="#communautes" className="btn border border-white/25 text-white hover:bg-white/10">Les communautés</Link>
          </div>
        </div>
      </section>

      <section id="agenda" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6">
        <h2 className="text-[26px] font-bold tracking-tight">À venir à l&apos;Institut</h2>
        <p className="mt-1 text-[15px] text-ink-2">Entrée libre, sur inscription auprès des communautés.</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((e) => (
            <li key={e.id} className="card overflow-hidden">
              <div className="h-1" style={{ background: e.communityColor }} />
              <div className="p-4">
                <p className="text-[13px] font-semibold uppercase tracking-wider text-ink-2">{fmtDateShort(e.startsAt)} · {fmtTime(new Date(e.startsAt))}</p>
                <p className="mt-1 text-[16px] font-semibold leading-snug">{e.title}</p>
                <p className="mt-1 text-[13px] text-ink-2">
                  <Link href={`/communautes/${e.communitySlug}`} className="hover:underline">{e.communityName}</Link> · {e.venue}
                </p>
                <div className="mt-3"><Badge>{EVENT_TYPES[e.type]}</Badge></div>
              </div>
            </li>
          ))}
          {upcoming.length === 0 && <li className="text-ink-2">Programme à venir.</li>}
        </ul>
      </section>

      <section id="communautes" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 sm:px-6">
        <h2 className="text-[26px] font-bold tracking-tight">Les communautés partenaires</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {comms.map((c) => (
            <Link key={c.id} href={`/communautes/${c.slug}`} className="card group p-4 transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(0,0,0,.25)]">
              <div className="mb-3 flex items-end gap-[3px]" aria-hidden>
                {Array.from({ length: Math.min(24, c.eventsCount) }).map((_, i) => (
                  <span key={i} className="w-[3px] rounded-full" style={{ height: 8 + ((i * 7 + c.name.length) % 18), background: c.color }} />
                ))}
              </div>
              <p className="text-[16px] font-semibold tracking-tight group-hover:underline">{c.name}</p>
              <p className="mt-1 line-clamp-2 text-[13px] text-ink-2">{c.description}</p>
              <p className="mt-3 text-[12px] text-ink-3">{c.eventsCount} événements · {fmtNum(c.participants)} participants</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
