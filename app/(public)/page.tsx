import Link from "next/link";
import { getStats, listCommunities, listEvents } from "@/lib/data";
import { MemoryStrip } from "@/components/charts";
import { fmtNum, pct, EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const TZ = "Africa/Lome";
const dayMonTime = (d: Date) =>
  `${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: TZ }).format(d)} · ${new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(d)}`;
const dayMon = (d: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: TZ }).format(d);
const year = (d: Date) => new Intl.DateTimeFormat("fr-FR", { year: "numeric", timeZone: TZ }).format(d);
const WORDS = ["Aucune", "Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze"];

export default async function Home() {
  const now = new Date();
  const stripFrom = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() - 10, 1));
  const stripTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1));
  const [stats, comms, upcoming, strip] = await Promise.all([
    getStats({ publicOnly: true, to: now }),
    listCommunities({ publicOnly: true }),
    listEvents({ publicOnly: true, from: now, status: "planifie", order: "asc", limit: 60 }),
    listEvents({ publicOnly: true, from: stripFrom, to: stripTo, order: "asc" }),
  ]);
  const firstDone = stats.events.find((e) => e.status === "realise");
  const nextBy = new Map<string, Date>();
  for (const e of upcoming) if (!nextBy.has(e.communityId)) nextBy.set(e.communityId, new Date(e.startsAt));
  const n = comms.length;
  const network = `${n < WORDS.length ? WORDS[n] : fmtNum(n)} communauté${n > 1 ? "s" : ""} partenaire${n > 1 ? "s" : ""}`;

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16">
          <p className="rise text-[11.5px] font-semibold uppercase tracking-[.16em] text-white/50">
            Lomé{firstDone && ` · depuis ${year(new Date(firstDone.startsAt))}`}
          </p>
          <h1 className="rise serif mt-3 max-w-4xl text-[44px] leading-[1.02] sm:text-[72px]">
            La mémoire vivante des communautés tech de Lomé.
          </h1>
          <p className="rise mt-5 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Ateliers, meetups, hackathons, formations : chaque événement accueilli à l&apos;Institut est archivé, mesuré et raconté.
          </p>
          <dl className="rise mt-8 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {[
              [fmtNum(stats.participants), "participants", stats.participants ? `dont ${stats.measuredShare} % mesurés par QR` : null],
              [fmtNum(stats.eventsDone), "événements", null],
              [`${pct(stats.youth, stats.participants)} %`, "de jeunes 15–35 ans", null],
              [String(n), "communautés", null],
            ].map(([v, l, sub]) => (
              <div key={l} className="border-l border-white/20 pl-4">
                <dd className="serif text-[40px] leading-none sm:text-[46px]">{v}</dd>
                <dt className="mt-1.5 text-[13px] text-white/65">{l}</dt>
                {sub && <p className="mt-0.5 text-[12px] text-white/45">{sub}</p>}
              </div>
            ))}
          </dl>
          <div className="mt-10">
            <MemoryStrip
              dark
              height={150}
              nowISO={now.toISOString()}
              from={stripFrom.toISOString()}
              to={stripTo.toISOString()}
              events={strip.map((e) => ({ id: e.id, title: e.title, startsAt: new Date(e.startsAt).toISOString(), participants: e.retained.total, status: e.status, communityId: e.communityId, communityName: e.communityName, color: e.communityColor }))}
            />
            <p className="mt-3 text-[12px] text-white/50">Chaque fil est un événement ; sa hauteur, le nombre de participants.</p>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/vitrine" className="btn bg-white text-ink hover:bg-white/90">Explorer la vitrine 3D →</Link>
            <Link href="#communautes" className="btn border border-white/30 text-white hover:bg-white/10">Les communautés</Link>
          </div>
        </div>
      </section>

      <section id="agenda" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-12 sm:px-6">
        <p className="kicker">Agenda</p>
        <h2 className="serif mt-1 text-[28px] leading-tight">À venir à l&apos;Institut</h2>
        <p className="mt-1 text-[14px] text-ink-2">Entrée libre, sur inscription auprès des communautés.</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.slice(0, 5).map((e) => (
            <li key={e.id} className="card p-4">
              <div className="mb-3 h-[3px] rounded-full" style={{ background: e.communityColor }} aria-hidden />
              <p className="text-[11.5px] font-semibold uppercase tracking-[.12em] text-ink-3">{dayMonTime(new Date(e.startsAt))}</p>
              <p className="mt-1.5 text-[15.5px] font-semibold leading-snug">{e.title}</p>
              <p className="mt-1 text-[13px] text-ink-2">
                <Link href={`/communautes/${e.communitySlug}`} className="hover:underline">{e.communityName}</Link>
                {` · ${EVENT_TYPES[e.type] ?? e.type} · ${e.venue}`}
              </p>
            </li>
          ))}
          {upcoming.length === 0 && <li className="text-[14px] text-ink-2">Le prochain programme sera publié ici.</li>}
        </ul>
      </section>

      <section id="communautes" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-12 pb-16 sm:px-6">
        <p className="kicker">Réseau</p>
        <h2 className="serif mt-1 text-[28px] leading-tight">{network}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {comms.map((c) => {
            const next = nextBy.get(c.id);
            return (
              <Link key={c.id} href={`/communautes/${c.slug}`} className="card group flex flex-col p-4 transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(0,0,0,.25)]">
                <div className="mb-3 h-[3px] rounded-full" style={{ background: c.color }} aria-hidden />
                <p className="text-[15.5px] font-semibold tracking-tight group-hover:underline">{c.name}</p>
                <p className="mt-1 line-clamp-2 text-[13px] text-ink-2">{c.themes.split(",").map((t) => t.trim()).filter(Boolean).join(", ") || c.description}</p>
                <p className="mt-auto pt-3 text-[12px] text-ink-3">
                  {c.eventsCount} événement{c.eventsCount > 1 ? "s" : ""} · {fmtNum(c.participants)} participants
                  {next && ` · prochain le ${dayMon(next)}`}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
