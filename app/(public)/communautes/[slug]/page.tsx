import { notFound } from "next/navigation";
import { getCommunityBySlug, getStats } from "@/lib/data";
import { MemoryStrip } from "@/components/charts";
import { BackLink } from "@/components/ui";
import { fmtNum, pct, EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const TZ = "Africa/Lome";
const dayNum = new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: TZ });
const monYear = new Intl.DateTimeFormat("fr-FR", { month: "short", year: "numeric", timeZone: TZ });
const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCommunityBySlug((await params).slug);
  return { title: c && c.isPublic && c.status !== "archivee" ? c.name : "Communauté" };
}

type Row = Awaited<ReturnType<typeof getStats>>["events"][number];

function EventLine({ e, color, upcoming }: { e: Row; color: string; upcoming: boolean }) {
  const at = new Date(e.startsAt);
  return (
    <li className="flex items-center gap-4 px-4 py-3 sm:px-5">
      <span className="w-12 shrink-0 text-center">
        <span className="serif block text-[24px] leading-none">{dayNum.format(at)}</span>
        <span className="mt-1 block text-[10.5px] uppercase tracking-wider text-ink-3">{monYear.format(at).replace(".", "")}</span>
      </span>
      <span className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: color }} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-snug">{e.title}</span>
        <span className="block text-[13px] text-ink-2">
          {[EVENT_TYPES[e.type] ?? e.type, e.venue, upcoming ? time.format(at) : null].filter(Boolean).join(" · ")}
        </span>
      </span>
      {!upcoming && (
        <span className="shrink-0 text-right">
          <span className="serif tnum block text-[22px] leading-none">{fmtNum(e.retained.total)}</span>
          <span className="text-[11px] text-ink-3">participants</span>
        </span>
      )}
    </li>
  );
}

export default async function PublicCommunity({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCommunityBySlug((await params).slug);
  if (!c || !c.isPublic || c.status === "archivee") notFound();
  const stats = await getStats({ communityId: c.id, publicOnly: true });
  const now = new Date();
  // Public : événements à venir (planifiés) et événements réalisés ; ni annulés, ni en attente de clôture.
  const upcoming = stats.events.filter((e) => e.status === "planifie" && new Date(e.startsAt) > now);
  const past = stats.events.filter((e) => e.status === "realise").reverse();
  const first = stats.events[0]?.startsAt;
  const themes = c.themes.split(",").map((t) => t.trim()).filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <BackLink href="/#communautes">Toutes les communautés</BackLink>
      <div className="h-1 rounded-full" style={{ background: c.color }} aria-hidden />
      <p className="kicker mt-5">{[c.quartier, c.foundedYear && `depuis ${c.foundedYear}`].filter(Boolean).join(" · ")}</p>
      <h1 className="serif mt-1 text-[40px] leading-[1.05] sm:text-[56px]">{c.name}</h1>
      {c.description && <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-ink-2">{c.description}</p>}
      {themes.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Thèmes">
          {themes.map((t) => (
            <li key={t} className="rounded-full border border-line-2 px-3 py-1 text-[13px] font-medium text-ink-2">{t}</li>
          ))}
        </ul>
      )}
      {(c.website || c.contactEmail) && (
        <p className="mt-4 text-[14px] text-ink-2">
          {c.website && <a className="underline underline-offset-2" href={c.website} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, "")}</a>}
          {c.website && c.contactEmail && " · "}
          {c.contactEmail && <a className="underline underline-offset-2" href={`mailto:${c.contactEmail}`}>{c.contactEmail}</a>}
        </p>
      )}

      <dl className="mt-8 grid grid-cols-3 gap-3">
        {[
          [fmtNum(stats.eventsDone), "événements à l'Institut"],
          [fmtNum(stats.participants), "participants"],
          [`${pct(stats.youth, stats.participants)} %`, "de jeunes 15–35 ans"],
        ].map(([v, l]) => (
          <div key={l} className="card px-4 py-3.5">
            <dd className="serif text-[30px] leading-none sm:text-[36px]">{v}</dd>
            <dt className="mt-1.5 text-[13px] text-ink-2">{l}</dt>
          </div>
        ))}
      </dl>

      {first && (
        <div className="card mt-3 p-4 sm:p-5">
          <MemoryStrip
            legend={false}
            nowISO={now.toISOString()}
            from={new Date(new Date(first).getTime() - 20 * 86400000).toISOString()}
            to={new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 1)).toISOString()}
            events={stats.events.map((e) => ({ id: e.id, title: e.title, startsAt: new Date(e.startsAt).toISOString(), participants: e.retained.total, status: e.status, communityId: e.communityId, communityName: e.communityName, color: e.communityColor }))}
          />
        </div>
      )}

      <section className="mt-10" aria-labelledby="a-venir">
        <h2 id="a-venir" className="serif text-[26px] leading-tight">À venir</h2>
        {upcoming.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-2">Aucun événement public annoncé pour l&apos;instant.</p>
        ) : (
          <ul className="card mt-3 divide-y divide-line">
            {upcoming.map((e) => <EventLine key={e.id} e={e} color={c.color} upcoming />)}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="deja">
        <h2 id="deja" className="serif text-[26px] leading-tight">Déjà accueillis à l&apos;Institut</h2>
        {past.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-2">Pas encore d&apos;événement public réalisé.</p>
        ) : (
          <ul className="card mt-3 divide-y divide-line">
            {past.map((e) => <EventLine key={e.id} e={e} color={c.color} upcoming={false} />)}
          </ul>
        )}
      </section>
    </div>
  );
}
