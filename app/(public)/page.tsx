import Link from "next/link";
import { getStats, listCommunities, listEvents } from "@/lib/data";
import { MemoryStrip } from "@/components/charts";
import { Monogram } from "@/components/Monogram";
import { fmtNum, pct, EVENT_TYPES } from "@/lib/format";

export const dynamic = "force-dynamic";

const TZ = "Africa/Lome";
const fmt = (o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...o });
const day = fmt({ day: "numeric" });
const month = fmt({ month: "short" });
const weekday = fmt({ weekday: "long" });
const time = fmt({ hour: "2-digit", minute: "2-digit" });
const dayMonth = fmt({ day: "numeric", month: "long" });
const year = fmt({ year: "numeric" });

export default async function Home() {
  const now = new Date();
  const stripFrom = new Date(
    Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() - 10, 1),
  );
  const stripTo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1),
  );
  const [stats, comms, upcoming, strip] = await Promise.all([
    getStats({ publicOnly: true, to: now }),
    listCommunities({ publicOnly: true }),
    listEvents({
      publicOnly: true,
      from: now,
      status: "planifie",
      order: "asc",
      limit: 60,
    }),
    listEvents({
      publicOnly: true,
      from: stripFrom,
      to: stripTo,
      order: "asc",
    }),
  ]);
  const firstDone = stats.events.find((e) => e.status === "realise");
  const nextBy = new Map<string, Date>();
  for (const e of upcoming)
    if (!nextBy.has(e.communityId))
      nextBy.set(e.communityId, new Date(e.startsAt));
  const next = upcoming[0];

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-12 sm:px-6 sm:pt-20 lg:grid-cols-[1fr_380px] lg:items-end lg:gap-16">
          <div>
            <h1 className="display max-w-3xl text-[42px] leading-[0.98] tracking-[-0.045em] sm:text-[64px]">
              Les communautés tech de Lomé, leurs rendez-vous et leur mémoire.
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">
              {comms.length} communautés partenaires de l&apos;Institut français
              du Togo. Leurs ateliers, meetups et hackathons, passés et à venir,
              réunis au même endroit.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#agenda" className="btn-primary rounded-full px-5">
                Voir l&apos;agenda
              </a>
              <Link href="/vitrine" className="btn-ghost rounded-full px-5">
                Explorer en 3D
              </Link>
            </div>
          </div>

          {next && (
            <Link
              href={`/communautes/${next.communitySlug}`}
              className="group relative block overflow-hidden rounded-[20px] border border-line bg-plane p-5 pl-6 transition-colors hover:border-line-2"
            >
              <span
                className="absolute inset-y-0 left-0 w-1.5"
                style={{ background: next.communityColor }}
                aria-hidden
              />
              <span className="block text-[13px] font-medium text-ink-3">
                Prochain rendez-vous
              </span>
              <span className="mt-4 flex items-end gap-3">
                <span className="display tnum text-[56px] leading-[0.8]">
                  {day.format(new Date(next.startsAt))}
                </span>
                <span className="pb-0.5 text-[14px] leading-tight text-ink-2">
                  <span className="block font-semibold capitalize text-ink">
                    {month.format(new Date(next.startsAt)).replace(".", "")}
                  </span>
                  <span className="block capitalize">
                    {weekday.format(new Date(next.startsAt))},{" "}
                    {time.format(new Date(next.startsAt))}
                  </span>
                </span>
              </span>
              <span className="mt-5 block text-[19px] font-semibold leading-snug tracking-[-0.015em] group-hover:underline">
                {next.title}
              </span>
              <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-2">
                <span className="font-medium text-ink">
                  {next.communityName}
                </span>
                <span>{next.venue}</span>
              </span>
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="memoire" className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <h2
              id="memoire"
              className="display max-w-xl text-[30px] leading-[1.05] sm:text-[40px]"
            >
              {fmtNum(stats.eventsDone)} événements accueillis
              {firstDone &&
                ` depuis ${year.format(new Date(firstDone.startsAt))}`}
              .
            </h2>
            <dl className="grid grid-cols-3 gap-6 sm:gap-10">
              {[
                [fmtNum(stats.participants), "participants"],
                [
                  `${pct(stats.youth, stats.participants)} %`,
                  "ont 15 à 35 ans",
                ],
                [`${stats.measuredShare} %`, "comptés par QR code"],
              ].map(([v, l]) => (
                <div key={l} className="flex flex-col-reverse">
                  <dt className="mt-1.5 text-[13px] text-white/60">{l}</dt>
                  <dd className="display tnum text-[26px] leading-none sm:text-[32px]">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div
            className="-mx-4 mt-10 overflow-x-auto px-4 sm:mx-0 sm:px-0"
            role="region"
            tabIndex={0}
            aria-label="Frise des événements, défilable"
          >
            <div className="min-w-[760px]">
              <MemoryStrip
                dark
                height={170}
                nowISO={now.toISOString()}
                from={stripFrom.toISOString()}
                to={stripTo.toISOString()}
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
              />
            </div>
          </div>
          <div>
            <p className="mt-4 max-w-xl text-[13px] text-white/55">
              Un trait par événement : sa hauteur donne le nombre de
              participants, sa couleur la communauté organisatrice.
            </p>
          </div>
        </div>
      </section>

      <section
        id="agenda"
        aria-labelledby="agenda-titre"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-14 sm:px-6 sm:pt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2
            id="agenda-titre"
            className="display text-[30px] leading-tight sm:text-[36px]"
          >
            Agenda
          </h2>
          <p className="text-[14px] text-ink-2">
            Entrée libre, inscription auprès de chaque communauté.
          </p>
        </div>
        {upcoming.length === 0 ? (
          <p className="mt-6 text-[15px] text-ink-2">
            Le prochain programme sera publié ici.
          </p>
        ) : (
          <ol className="mt-6 overflow-hidden rounded-[20px] border border-line bg-white">
            {upcoming.slice(0, 6).map((e) => {
              const at = new Date(e.startsAt);
              return (
                <li key={e.id} className="border-b border-line last:border-b-0">
                  <Link
                    href={`/communautes/${e.communitySlug}`}
                    className="grid grid-cols-[52px_1fr] items-center gap-4 px-4 py-4 transition-colors hover:bg-plane sm:grid-cols-[72px_1fr_auto] sm:px-6"
                  >
                    <span className="text-center">
                      <span className="display tnum block text-[28px] leading-none">
                        {day.format(at)}
                      </span>
                      <span className="mt-1 block text-[12.5px] font-medium capitalize text-ink-3">
                        {month.format(at).replace(".", "")}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[16px] font-semibold leading-snug tracking-[-0.01em] sm:truncate">
                        {e.title}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13.5px] text-ink-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <span
                            className="size-2 rounded-full"
                            style={{ background: e.communityColor }}
                            aria-hidden
                          />
                          {e.communityName}
                        </span>
                        <span>{EVENT_TYPES[e.type] ?? e.type}</span>
                        <span className="sm:hidden">{time.format(at)}</span>
                      </span>
                    </span>
                    <span className="hidden text-right text-[13.5px] text-ink-2 sm:block">
                      <span className="block font-medium capitalize text-ink">
                        {weekday.format(at)}, {time.format(at)}
                      </span>
                      <span className="block">{e.venue}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section
        id="communautes"
        aria-labelledby="communautes-titre"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-14 pb-20 sm:px-6 sm:pt-20"
      >
        <h2
          id="communautes-titre"
          className="display text-[30px] leading-tight sm:text-[36px]"
        >
          Communautés
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {comms.map((c) => {
            const nextAt = nextBy.get(c.id);
            const themes = c.themes
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean);
            return (
              <li key={c.id}>
                <Link
                  href={`/communautes/${c.slug}`}
                  className="group flex h-full flex-col rounded-[20px] border border-line bg-white p-5 transition-colors hover:border-line-2"
                >
                  <Monogram name={c.name} color={c.color} />
                  <span className="mt-4 text-[17px] font-semibold leading-snug tracking-[-0.015em] group-hover:underline">
                    {c.name}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[13.5px] text-ink-2">
                    {themes.length ? themes.join(", ") : c.description}
                  </span>
                  <span className="mt-auto grid grid-cols-2 gap-3 pt-5 text-[13px] text-ink-3">
                    <span>
                      <span className="display tnum block text-[20px] leading-none text-ink">
                        {c.eventsCount}
                      </span>
                      événement{c.eventsCount > 1 ? "s" : ""}
                    </span>
                    <span>
                      <span className="display tnum block text-[20px] leading-none text-ink">
                        {fmtNum(c.participants)}
                      </span>
                      participants
                    </span>
                  </span>
                  <span className="mt-4 self-start rounded-full bg-plane px-3 py-1.5 text-[12.5px] font-medium text-ink-2">
                    {nextAt
                      ? `Prochain le ${dayMonth.format(nextAt)}`
                      : "Pas de date annoncée"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
