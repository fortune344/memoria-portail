import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { listEvents, listCommunities } from "@/lib/data";
import { PageHeader, Badge, Dot, Empty } from "@/components/ui";
import { EVENT_TYPES, EVENT_STATUS, fmtMonth, fmtNum, fmtTime } from "@/lib/format";

export const metadata = { title: "Événements" };

type SP = { q?: string; communaute?: string; type?: string; statut?: string; annee?: string };

export default async function EventsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const isAdmin = u.role === "admin";
  const communityId = isAdmin ? sp.communaute || undefined : (u.communityId ?? "∅");
  const year = sp.annee ? Number(sp.annee) : undefined;
  const [list, comms] = await Promise.all([
    listEvents({
      communityId,
      type: sp.type || undefined,
      status: sp.statut || undefined,
      q: sp.q?.trim() || undefined,
      from: year ? new Date(Date.UTC(year, 0, 1)) : undefined,
      to: year ? new Date(Date.UTC(year, 11, 31, 23, 59)) : undefined,
    }),
    isAdmin ? listCommunities() : Promise.resolve([]),
  ]);
  const groups = new Map<string, typeof list>();
  for (const e of list) {
    const k = new Date(e.startsAt).toISOString().slice(0, 7);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const total = list.filter((e) => e.status === "realise").reduce((a, e) => a + e.participantsTotal, 0);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="rise">
      <PageHeader
        kicker="Historique"
        title="Événements"
        description={`${list.length} événement${list.length > 1 ? "s" : ""} · ${fmtNum(total)} participants`}
        actions={
          <>
            <a href={`/api/export/evenements?format=csv${qs ? `&${qs}` : ""}`} className="btn-ghost btn-sm">Export CSV / Notion</a>
            <Link href="/espace/evenements/nouveau" className="btn-primary btn-sm">+ Nouvel événement</Link>
          </>
        }
      />
      <form className="card mb-5 grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-[2fr_1.3fr_1fr_1fr_.8fr_auto]" role="search">
        <input name="q" defaultValue={sp.q} placeholder="Rechercher (titre, compte rendu…)" className="field" aria-label="Recherche" />
        {isAdmin ? (
          <select name="communaute" defaultValue={sp.communaute ?? ""} className="field" aria-label="Communauté">
            <option value="">Toutes les communautés</option>
            {comms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        ) : <span className="hidden lg:block" />}
        <select name="type" defaultValue={sp.type ?? ""} className="field" aria-label="Format">
          <option value="">Tous formats</option>
          {Object.entries(EVENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="statut" defaultValue={sp.statut ?? ""} className="field" aria-label="Statut">
          <option value="">Tous statuts</option>
          {Object.entries(EVENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="annee" defaultValue={sp.annee ?? ""} className="field" aria-label="Année">
          <option value="">Toutes années</option>
          {[2027, 2026, 2025].map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="btn-primary">Filtrer</button>
      </form>

      {list.length === 0 ? (
        <Empty title="Aucun événement trouvé">Modifiez les filtres ou créez un événement.</Empty>
      ) : (
        <div className="space-y-5">
          {[...groups.entries()].map(([month, evs]) => (
            <section key={month}>
              <h2 className="mb-2 flex items-baseline gap-2 px-1 text-[13px] font-semibold uppercase tracking-[.1em] text-ink-3">
                {fmtMonth(new Date(month + "-01T12:00:00Z"))}
                <span className="font-normal normal-case tracking-normal">· {evs.length}</span>
              </h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {evs.map((e) => (
                  <li key={e.id}>
                    <Link href={`/espace/evenements/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-plane sm:gap-4">
                      <div className="w-10 shrink-0 text-center">
                        <p className="text-[18px] font-bold leading-none">{new Date(e.startsAt).getUTCDate()}</p>
                        <p className="mt-0.5 text-[11px] text-ink-3">{fmtTime(new Date(e.startsAt))}</p>
                      </div>
                      <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: e.communityColor }} aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-medium">{e.title}</p>
                        <p className="flex items-center gap-1.5 truncate text-[13px] text-ink-2">
                          {e.communityName} · {EVENT_TYPES[e.type]}
                          {e.status === "realise" && !e.report && <span className="text-warn-ink"> · ▲ CR manquant</span>}
                        </p>
                      </div>
                      {e.status === "realise" ? (
                        <div className="text-right">
                          <p className="tnum text-[15px] font-semibold">{e.participantsTotal}</p>
                          <p className="text-[11px] text-ink-3">participants</p>
                        </div>
                      ) : (
                        <Badge tone={e.status === "annule" ? "crit" : "info"}>{EVENT_STATUS[e.status]}</Badge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <p className="mt-4 text-[12px] text-ink-3"><Dot color="#191919" size={6} /> L&apos;export CSV s&apos;importe directement dans une base Notion (Importer → CSV).</p>
    </div>
  );
}
