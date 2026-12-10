import { notFound } from "next/navigation";
import { getCommunityBySlug, getStats } from "@/lib/data";
import { MemoryStrip } from "@/components/charts";
import { Monogram } from "@/components/Monogram";
import { BackLink } from "@/components/ui";
import { fmtNum, pct, EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const TZ = "Africa/Lome";
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...o });
const day = fmt({ day: "numeric" });
const monYear = fmt({ month: "short", year: "numeric" });
const weekdayTime = fmt({ weekday: "long", hour: "2-digit", minute: "2-digit" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCommunityBySlug((await params).slug);
  return { title: c && c.isPublic && c.status !== "archivee" ? c.name : "Communauté" };
}

type Row = Awaited<ReturnType<typeof getStats>>["events"][number];

function EventLine({ e, upcoming }: { e: Row; upcoming: boolean }) {
  const at = new Date(e.startsAt);
  return (
    <li className="grid grid-cols-[52px_1fr_auto] items-center gap-4 border-b border-line px-4 py-4 last:border-b-0 sm:grid-cols-[72px_1fr_auto] sm:px-6">
      <span className="text-center">
        <span className="display tnum block text-[26px] leading-none">{day.format(at)}</span>
        <span className="mt-1 block text-[12px] font-medium text-ink-3">{monYear.format(at).replace(".", "")}</span>
      </span>
      <span className="min-w-0">
        <span className="block text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">{e.title}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13.5px] text-ink-2">
          <span>{EVENT_TYPES[e.type] ?? e.type}</span>
          <span>{e.venue}</span>
          {upcoming && <span className="capitalize">{weekdayTime.format(at)}</span>}
        </span>
      </span>
      {!upcoming && (
        <span className="text-right">
          <span className="display tnum block text-[20px] leading-none">{fmtNum(e.retained.total)}</span>
          <span className="text-[12px] text-ink-3">participants</span>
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
  const where = [c.quartier, c.foundedYear && `créée en ${c.foundedYear}`].filter(Boolean).join(", ");

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-5xl px-4 pt-6 pb-10 sm:px-6 sm:pb-12">
          <BackLink href="/#communautes">Toutes les communautés</BackLink>
          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
            <Monogram name={c.name} color={c.color} size={72} />
            <div className="min-w-0">
              <h1 className="display text-[38px] leading-[1] tracking-[-0.045em] sm:text-[56px]">{c.name}</h1>
              {where && <p className="mt-3 text-[14px] text-ink-3">{where}</p>}
              {c.description && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-2">{c.description}</p>}
              {themes.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Thèmes">
                  {themes.map((t) => (
                    <li key={t} className="rounded-full bg-plane px-3 py-1 text-[13px] font-medium text-ink-2">{t}</li>
                  ))}
                </ul>
              )}
              {(c.website || c.contactEmail) && (
                <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
                  {c.website && (
                    <a className="font-medium underline decoration-line-2 underline-offset-4 hover:decoration-ink" href={c.website} target="_blank" rel="noreferrer">
                      {c.website.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                  {c.contactEmail && (
                    <a className="font-medium underline decoration-line-2 underline-offset-4 hover:decoration-ink" href={`mailto:${c.contactEmail}`}>
                      {c.contactEmail}
                    </a>
                  )}
                </p>
              )}
            </div>
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-line pt-6 sm:max-w-xl">
            {[
              [fmtNum(stats.eventsDone), "événements à l'Institut"],
              [fmtNum(stats.participants), "participants"],
              [`${pct(stats.youth, stats.participants)} %`, "ont 15 à 35 ans"],
            ].map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse">
                <dt className="mt-1.5 text-[13px] text-ink-2">{l}</dt>
                <dd className="display tnum text-[28px] leading-none sm:text-[34px]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        {first && (
          <div className="rounded-[20px] border border-line bg-white p-4 sm:p-6">
            <MemoryStrip
              legend={false}
              nowISO={now.toISOString()}
              from={new Date(new Date(first).getTime() - 20 * 86400000).toISOString()}
              to={new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 3, 1)).toISOString()}
              events={stats.events.map((e) => ({ id: e.id, title: e.title, startsAt: new Date(e.startsAt).toISOString(), participants: e.retained.total, status: e.status, communityId: e.communityId, communityName: e.communityName, color: e.communityColor }))}
            />
          </div>
        )}

        <section className="mt-12" aria-labelledby="a-venir">
          <h2 id="a-venir" className="display text-[26px] leading-tight sm:text-[30px]">À venir</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-[15px] text-ink-2">Aucun événement public annoncé pour l&apos;instant.</p>
          ) : (
            <ul className="mt-5 overflow-hidden rounded-[20px] border border-line bg-white">
              {upcoming.map((e) => <EventLine key={e.id} e={e} upcoming />)}
            </ul>
          )}
        </section>

        <section className="mt-12" aria-labelledby="deja">
          <h2 id="deja" className="display text-[26px] leading-tight sm:text-[30px]">Déjà accueillis à l&apos;Institut</h2>
          {past.length === 0 ? (
            <p className="mt-3 text-[15px] text-ink-2">Pas encore d&apos;événement public réalisé.</p>
          ) : (
            <ul className="mt-5 overflow-hidden rounded-[20px] border border-line bg-white">
              {past.map((e) => <EventLine key={e.id} e={e} upcoming={false} />)}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
