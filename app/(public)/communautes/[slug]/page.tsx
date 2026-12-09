import { notFound } from "next/navigation";
import { getCommunityBySlug, getStats } from "@/lib/data";
import { MemoryStrip } from "@/components/charts";
import { Badge, BackLink } from "@/components/ui";
import { fmtNum, fmtDate, pct, EVENT_TYPES, EVENT_STATUS } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCommunityBySlug((await params).slug);
  return { title: c?.name ?? "Communauté" };
}

export default async function PublicCommunity({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCommunityBySlug((await params).slug);
  if (!c || !c.isPublic || c.status === "archivee") notFound();
  const stats = await getStats({ communityId: c.id, publicOnly: true });
  const now = new Date();
  const first = stats.events[0]?.startsAt;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <BackLink href="/#communautes">Toutes les communautés</BackLink>
      <div className="h-2 rounded-full" style={{ background: c.color }} />
      <h1 className="mt-5 text-[36px] font-bold leading-tight tracking-tight sm:text-[48px]">{c.name}</h1>
      <p className="mt-1 text-[15px] text-ink-2">{[c.quartier, c.foundedYear && `depuis ${c.foundedYear}`].filter(Boolean).join(" · ")}</p>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed">{c.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{c.themes.split(",").filter(Boolean).map((t) => <Badge key={t}>{t.trim()}</Badge>)}</div>
      <p className="mt-3 text-[14px] text-ink-2">
        {c.website && <a className="underline" href={c.website} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, "")}</a>}
        {c.contactEmail && <> · {c.contactEmail}</>}
      </p>
      <div className="mt-8 grid grid-cols-3 gap-3">
        {[[String(stats.eventsDone), "événements à l'IFT"], [fmtNum(stats.participants), "participants"], [`${pct(stats.youth, stats.participants)} %`, "de jeunes"]].map(([v, l]) => (
          <div key={l} className="card p-4"><p className="text-[28px] font-bold leading-none tracking-tight">{v}</p><p className="mt-1 text-[13px] text-ink-2">{l}</p></div>
        ))}
      </div>
      {first && (
        <div className="card mt-3 p-5">
          <MemoryStrip legend={false} nowISO={now.toISOString()} from={new Date(new Date(first).getTime() - 20 * 86400000).toISOString()} to={new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 1)).toISOString()}
            events={stats.events.map((e) => ({ id: e.id, title: e.title, startsAt: new Date(e.startsAt).toISOString(), participants: e.participantsTotal, status: e.status, communityId: e.communityId, communityName: e.communityName, color: e.communityColor }))} />
        </div>
      )}
      <h2 className="mt-10 text-[22px] font-bold tracking-tight">Historique</h2>
      <ul className="card mt-3 divide-y divide-line">
        {[...stats.events].reverse().map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-4 py-3">
            <span className="w-28 shrink-0 text-[13px] text-ink-2">{fmtDate(e.startsAt)}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px]">{e.title}</span><span className="text-[12px] text-ink-3">{EVENT_TYPES[e.type]}</span></span>
            {e.status === "realise" ? <span className="tnum text-[14px] font-semibold">{e.participantsTotal}</span> : <Badge tone={e.status === "annule" ? "crit" : "info"}>{EVENT_STATUS[e.status]}</Badge>}
          </li>
        ))}
      </ul>
    </div>
  );
}
