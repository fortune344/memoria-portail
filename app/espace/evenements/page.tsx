import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { listEventsPage, listCommunities } from "@/lib/data";
import { filtersFromParams, groupByMonth, type EventListParams } from "@/lib/events-view";
import { PageHeader, Badge, Empty } from "@/components/ui";
import { ExportMenu } from "@/components/ExportMenu";
import { NotionMenuItem } from "@/components/NotionActions";
import { syncAllAction } from "@/lib/actions/notion";
import { notionStatus } from "@/lib/notion";
import { Pagination } from "@/components/Pagination";
import { DateField } from "@/components/DateField";
import { EVENT_TYPES, EVENT_STATUS, fmtNum, fmtTime } from "@/lib/format";

export const metadata = { title: "Événements" };

const PER_PAGE = 30;

export default async function EventsPage({ searchParams }: { searchParams: Promise<EventListParams> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const isAdmin = u.role === "admin";
  const now = new Date();
  const filters = filtersFromParams(sp, u, now);
  const scope = { communityId: filters.communityId };
  const page = Math.max(1, Number(sp.page) || 1);

  const [list, missing, toClose, comms, notion] = await Promise.all([
    listEventsPage({ ...filters, page, perPage: PER_PAGE }),
    listEventsPage({ ...scope, missingReport: true, page: 1, perPage: 1 }),
    listEventsPage({ ...scope, toClose: true, now, page: 1, perPage: 1 }),
    isAdmin ? listCommunities() : Promise.resolve([]),
    isAdmin ? notionStatus() : Promise.resolve(null),
  ]);
  const groups = groupByMonth(list.rows);

  // URL de la liste avec des paramètres remplacés (les filtres en cours sont conservés).
  const keep = Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][];
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(keep);
    for (const [k, v] of Object.entries(patch)) (v ? p.set(k, v) : p.delete(k));
    const s = p.toString();
    return `/espace/evenements${s ? `?${s}` : ""}`;
  };
  const exportQs = new URLSearchParams(keep).toString();
  const chips: { label: string; count?: number; on: boolean; to: string }[] = [
    { label: "Tous", on: !sp.statut && !sp.a_faire, to: href({ statut: undefined, a_faire: undefined }) },
    { label: "Réalisés", on: sp.statut === "realise" && !sp.a_faire, to: href({ statut: "realise", a_faire: undefined }) },
    { label: "Planifiés", on: sp.statut === "planifie" && !sp.a_faire, to: href({ statut: "planifie", a_faire: undefined }) },
    { label: "Sans compte rendu", count: missing.total, on: sp.a_faire === "compte-rendu", to: href({ a_faire: "compte-rendu", statut: undefined }) },
    ...(toClose.total ? [{ label: "À clôturer", count: toClose.total, on: sp.a_faire === "cloturer", to: href({ a_faire: "cloturer", statut: undefined }) }] : []),
  ];
  const activeFilters = [sp.communaute && isAdmin, sp.type, sp.du, sp.au].filter(Boolean).length;
  const first = (list.page - 1) * PER_PAGE + 1;

  return (
    <div className="rise">
      <PageHeader
        kicker="Registre"
        title="Événements"
        description={`${fmtNum(list.total)} événement${list.total > 1 ? "s" : ""} · ${fmtNum(list.participants)} participants${sp.a_faire || sp.statut || activeFilters || sp.q ? " dans cette sélection" : ""}`}
        actions={
          <>
            <ExportMenu
              csvHref={`/api/export/evenements?format=csv${exportQs ? `&${exportQs}` : ""}`}
              mdHref={`/api/export/evenements?format=md${exportQs ? `&${exportQs}` : ""}`}
              extra={notion?.token && notion.prepared ? <NotionMenuItem action={syncAllAction} /> : undefined}
            />
            <Link href="/espace/evenements/nouveau" className="btn-primary btn-sm">+ Nouvel événement</Link>
          </>
        }
      />

      <div className="mb-5 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <form role="search" className="flex-1">
            {keep.filter(([k]) => k !== "q").map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <label htmlFor="q" className="sr-only">Rechercher un événement</label>
            <input id="q" name="q" type="search" defaultValue={sp.q} placeholder="⌕ Rechercher un titre, un compte rendu…" className="field" />
          </form>
          <nav aria-label="Filtres rapides" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:pb-0">
            {chips.map((c) => (
              <Link
                key={c.label}
                href={c.to}
                aria-current={c.on ? "true" : undefined}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13.5px] ${
                  c.on ? "border-ink bg-ink font-semibold text-white" : "border-line-2 bg-white text-ink hover:bg-plane"
                }`}
              >
                {c.label}
                {c.count !== undefined && <b className={`tnum ${c.on ? "text-white" : "text-crit"}`}>{c.count}</b>}
              </Link>
            ))}
          </nav>
        </div>

        <details className="card group" open={activeFilters > 0 || undefined}>
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between px-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
            <span>
              Filtres{activeFilters > 0 && <span className="ml-1.5 font-normal text-ink-2">· {activeFilters} actif{activeFilters > 1 ? "s" : ""}</span>}
            </span>
            <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <form className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_auto] lg:items-end">
            {sp.q && <input type="hidden" name="q" value={sp.q} />}
            {sp.statut && <input type="hidden" name="statut" value={sp.statut} />}
            {sp.a_faire && <input type="hidden" name="a_faire" value={sp.a_faire} />}
            {isAdmin && (
              <div>
                <label className="label" htmlFor="communaute">Communauté</label>
                <select id="communaute" name="communaute" defaultValue={sp.communaute ?? ""} className="field">
                  <option value="">Toutes les communautés</option>
                  {comms.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="label" htmlFor="type">Format</label>
              <select id="type" name="type" defaultValue={sp.type ?? ""} className="field">
                <option value="">Tous les formats</option>
                {Object.entries(EVENT_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <DateField name="du" label="Du" defaultValue={filters.from ? sp.du : undefined} compact />
            <DateField name="au" label="Au" defaultValue={filters.to ? sp.au : undefined} compact />
            <div className="flex gap-2">
              <button className="btn-primary">Appliquer</button>
              {activeFilters > 0 && (
                <Link href={href({ communaute: undefined, type: undefined, du: undefined, au: undefined })} className="btn-ghost">
                  Effacer
                </Link>
              )}
            </div>
          </form>
        </details>
      </div>

      {list.rows.length === 0 ? (
        <Empty
          title={sp.a_faire === "compte-rendu" ? "Tous les comptes rendus sont rédigés" : "Aucun événement trouvé"}
          action={
            <Link href="/espace/evenements" className="btn-ghost btn-sm">
              Voir tous les événements
            </Link>
          }
        >
          {sp.a_faire ? "Rien à faire ici pour l'instant." : "Modifiez la recherche ou les filtres, ou créez un événement."}
        </Empty>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => {
            const done = g.rows.filter((e) => e.status === "realise");
            return (
              <section key={g.month} aria-labelledby={`m-${g.month}`}>
                <h2
                  id={`m-${g.month}`}
                  className="sticky top-[57px] z-10 -mx-1 mb-1 flex items-baseline justify-between gap-3 border-b border-line bg-plane/95 px-1 pt-2 pb-2 backdrop-blur lg:top-0"
                >
                  <span className="serif text-[21px] capitalize leading-none">{g.label}</span>
                  <span className="text-[12.5px] text-ink-3">
                    {g.rows.length} événement{g.rows.length > 1 ? "s" : ""}
                    {done.length > 0 && ` · ${fmtNum(done.reduce((a, e) => a + e.retained.total, 0))} participants`}
                  </span>
                </h2>
                <ul className="divide-y divide-line">
                  {g.rows.map((e) => {
                    const d = new Date(e.startsAt);
                    const noReport = e.status === "realise" && !e.report?.trim();
                    const late = e.status === "planifie" && d < now;
                    return (
                      <li key={e.id}>
                        <Link href={`/espace/evenements/${e.id}`} className="grid grid-cols-[38px_4px_1fr_auto] items-center gap-3 rounded-lg px-1 py-3 hover:bg-white sm:gap-4 sm:px-2">
                          <span className="text-center leading-none">
                            <span className="serif tnum block text-[22px]">{d.getUTCDate()}</span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                              {new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(d).replace(".", "")}
                            </span>
                          </span>
                          <span className="h-10 w-[4px] rounded-full" style={{ background: e.communityColor }} aria-hidden />
                          <span className="min-w-0">
                            <span className="block text-[15px] font-semibold leading-snug sm:truncate">{e.title}</span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-ink-2">
                              <span className="truncate">
                                {e.communityName} · {EVENT_TYPES[e.type]} · {e.venue.replace("IFT — ", "")} · {fmtTime(d)}
                              </span>
                              {noReport && <Badge tone="warn">compte rendu manquant</Badge>}
                              {late && <Badge tone="warn">à clôturer</Badge>}
                            </span>
                          </span>
                          {e.status === "realise" ? (
                            <span className="text-right">
                              <span className="serif tnum block text-[22px] leading-none">{e.retained.total}</span>
                              <span className={`mt-1 block text-[11px] ${e.retained.source === "mesure" ? "font-semibold text-good" : "text-ink-3"}`}>
                                {e.retained.source === "mesure" ? "● mesuré QR" : "déclaré"}
                              </span>
                            </span>
                          ) : (
                            <Badge tone={e.status === "annule" ? "crit" : "info"}>{EVENT_STATUS[e.status]}</Badge>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-line pt-4 sm:flex-row">
            <p className="text-[13px] text-ink-3">
              {first}–{first + list.rows.length - 1} sur {fmtNum(list.total)}
            </p>
            <Pagination page={list.page} pages={list.pages} hrefFor={(p) => href({ page: p > 1 ? String(p) : undefined })} />
          </div>
        </div>
      )}
    </div>
  );
}
