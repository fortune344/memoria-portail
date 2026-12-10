import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { getStatsCompared, listCommunities, getCommunity } from "@/lib/data";
import { notionStatus } from "@/lib/notion";
import { bilanContext } from "@/lib/bilan";
import { delta } from "@/lib/impact";
import { PageHeader, Card, CardTitle } from "@/components/ui";
import { Kpi } from "@/components/Kpi";
import { DateField } from "@/components/DateField";
import { MonthlyColumns, ShareMeter, CommunityBars } from "@/components/charts";
import { BilanGenerator } from "@/components/BilanGenerator";
import { fmtNum, fmtDate, pct, EVENT_TYPES } from "@/lib/format";

export const metadata = { title: "Impact & bilans" };

type SP = { du?: string; au?: string; communaute?: string };

const isoDay = (v: string | undefined) => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : v;
};
const day = (d: Date) => d.toISOString().slice(0, 10);

export default async function ImpactPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const isAdmin = u.role === "admin";
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const today = day(now);

  let from = isoDay(sp.du) ?? `${y}-01-01`;
  let to = isoDay(sp.au) ?? today;
  if (from > to) [from, to] = [to, from];
  const communityId = isAdmin ? sp.communaute || undefined : (u.communityId ?? "∅");

  const [{ cur, prev }, comms, community, notion] = await Promise.all([
    getStatsCompared({ communityId, from: new Date(`${from}T00:00:00.000Z`), to: new Date(`${to}T23:59:59.999Z`) }),
    isAdmin ? listCommunities() : Promise.resolve([]),
    communityId && communityId !== "∅" ? getCommunity(communityId) : Promise.resolve(null),
    isAdmin ? notionStatus() : Promise.resolve(null),
  ]);
  const scopeName = community?.name ?? "Communautés partenaires de l'IFT";
  const label = `du ${fmtDate(from)} au ${fmtDate(to)}`;
  const ctx = bilanContext(cur, prev, label, scopeName);

  const presets = [
    { label: "Ce mois", du: day(new Date(Date.UTC(y, m, 1))), au: today },
    { label: "Ce trimestre", du: day(new Date(Date.UTC(y, m - (m % 3), 1))), au: today },
    { label: String(y), du: `${y}-01-01`, au: today },
    { label: String(y - 1), du: `${y - 1}-01-01`, au: `${y - 1}-12-31` },
    { label: "12 mois", du: day(new Date(Date.UTC(y - 1, m, now.getUTCDate() + 1))), au: today },
  ];
  const scopeQs = isAdmin && sp.communaute ? `&communaute=${encodeURIComponent(sp.communaute)}` : "";
  const q = (p: { du: string; au: string }) => `?du=${p.du}&au=${p.au}${scopeQs}`;
  const trace = (extra = "") => `/espace/evenements?du=${from}&au=${to}${scopeQs}&statut=realise${extra}`;
  const custom = !presets.some((p) => p.du === from && p.au === to);

  const youthShare = pct(cur.youth, cur.participants);
  const womenShare = pct(cur.women, cur.participants);

  return (
    <div className="rise space-y-5">
      <PageHeader
        kicker="Pilotage"
        title="Impact & bilans"
        description={`${scopeName} · ${label}`}
        actions={
          <nav aria-label="Période" className="flex flex-wrap items-center gap-1.5 print:hidden">
            {presets.map((p) => {
              const on = p.du === from && p.au === to;
              return (
                <Link
                  key={p.label}
                  href={q(p)}
                  aria-current={on ? "true" : undefined}
                  className={`inline-flex min-h-[38px] items-center rounded-full border px-3.5 text-[13.5px] ${on ? "border-ink bg-ink font-semibold text-white" : "border-line-2 bg-white hover:bg-plane"}`}
                >
                  {p.label}
                </Link>
              );
            })}
          </nav>
        }
      />

      <details className="card group print:hidden" open={custom || Boolean(sp.communaute) || undefined}>
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between px-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
          <span>
            Période et périmètre
            <span className="ml-1.5 font-normal text-ink-2">· {custom ? "dates libres" : "période prédéfinie"}{community ? ` · ${community.name}` : ""}</span>
          </span>
          <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-180">▾</span>
        </summary>
        <form className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto] lg:items-end">
          <DateField name="du" label="Du" defaultValue={from} compact />
          <DateField name="au" label="Au" defaultValue={to} compact />
          {isAdmin ? (
            <div>
              <label className="label" htmlFor="communaute">Périmètre</label>
              <select id="communaute" name="communaute" defaultValue={sp.communaute ?? ""} className="field">
                <option value="">Toutes les communautés</option>
                {comms.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          ) : (
            <p className="self-center text-[13px] text-ink-3">Périmètre : {scopeName}</p>
          )}
          <button className="btn-primary">Appliquer</button>
        </form>
      </details>

      <section aria-label="Indicateurs" className="grid grid-cols-2 gap-3 xl:grid-cols-4 print:grid-cols-4 print:gap-2">
        <div className="col-span-2 xl:col-span-1 xl:row-span-2 print:col-span-1 print:row-span-2">
          <Kpi
            big
            label="Participants"
            value={fmtNum(cur.participants)}
            delta={delta(cur.participants, prev.participants)}
            note={`${fmtNum(prev.participants)} sur la période précédente de même durée`}
            spark={cur.months.map((x) => x.participants)}
            href={trace()}
          />
        </div>
        <Kpi label="Événements réalisés" value={fmtNum(cur.eventsDone)} delta={delta(cur.eventsDone, prev.eventsDone)} href={trace()} />
        <Kpi label="Communautés actives" value={fmtNum(cur.activeCommunities)} delta={delta(cur.activeCommunities, prev.activeCommunities)} href={trace()} />
        <Kpi
          label="Jeunes 15–35 ans"
          value={`${youthShare} %`}
          points={youthShare - pct(prev.youth, prev.participants)}
          note={`${fmtNum(cur.youth)} jeunes`}
          href={trace()}
        />
        <Kpi
          label="Femmes"
          value={`${womenShare} %`}
          points={womenShare - pct(prev.women, prev.participants)}
          note={`${fmtNum(cur.women)} participantes`}
          href={trace()}
        />
        <Kpi
          label="Heures de formation"
          value={fmtNum(cur.hours)}
          delta={delta(cur.hours, prev.hours)}
          note="participants × durée, quand l'heure de fin est connue"
          href={trace()}
        />
        <Kpi
          label="Mesurés par QR"
          value={`${cur.measuredShare} %`}
          points={cur.measuredShare - prev.measuredShare}
          note="des participants comptés ; le reste est déclaré par les organisateurs"
          href={trace()}
        />
      </section>

      <p className="text-[12.5px] text-ink-3 print:hidden">
        Chaque chiffre ci-dessus ouvre la liste des événements qui le composent : rien n'est affiché qui ne puisse être retrouvé.
      </p>

      <div className="grid items-start gap-4 lg:grid-cols-[1.7fr_1fr] print:block">
        <BilanGenerator
          from={from}
          to={to}
          communityId={communityId === "∅" ? undefined : communityId}
          scopeName={scopeName}
          notion={Boolean(notion?.token && (notion.parent || notion.prepared))}
          baseMarkdown={ctx.markdown}
          known={ctx.known}
        />
        <div className="space-y-4 print:hidden">
          {cur.communities.length > 1 && (
            <Card>
              <CardTitle aside="participants">Par communauté</CardTitle>
              <div className="px-5 pb-5">
                <CommunityBars data={cur.communities} />
              </div>
            </Card>
          )}
          <Card>
            <CardTitle>Exports</CardTitle>
            <div className="flex flex-wrap gap-2 px-5 pb-5">
              <a className="btn-ghost btn-sm" href={`/api/export/evenements?format=csv&du=${from}&au=${to}${scopeQs}`}>Tableur CSV</a>
              <a className="btn-ghost btn-sm" href={`/api/export/evenements?format=md&du=${from}&au=${to}${scopeQs}`}>Archive Markdown</a>
            </div>
            <p className="px-5 pb-5 text-[12.5px] text-ink-3">Les événements de la période, avec la source de chaque chiffre (mesuré ou déclaré).</p>
          </Card>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr] print:hidden">
        <Card>
          <CardTitle aside="participants par mois">Fréquentation</CardTitle>
          <div className="px-3 pb-4 sm:px-5">
            <MonthlyColumns data={cur.months} />
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardTitle>Public touché</CardTitle>
            <div className="space-y-5 px-5 pb-5">
              <ShareMeter label="Jeunes (15–35 ans)" part={cur.youth} total={cur.participants} />
              <ShareMeter label="Femmes" part={cur.women} total={cur.participants} color="#6a4ce2" track="#e4defb" />
            </div>
          </Card>
          <Card>
            <CardTitle>Par format</CardTitle>
            <table className="w-full text-[14px]">
              <thead className="border-y border-line bg-plane text-[12px] uppercase tracking-wider text-ink-3">
                <tr>
                  <th className="px-5 py-2 text-left font-semibold">Format</th>
                  <th className="px-3 py-2 text-right font-semibold">Événements</th>
                  <th className="px-5 py-2 text-right font-semibold">Participants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cur.types.map((t) => (
                  <tr key={t.type}>
                    <td className="px-5 py-2.5">
                      <Link className="hover:underline" href={trace(`&type=${t.type}`)}>{EVENT_TYPES[t.type]}</Link>
                    </td>
                    <td className="tnum px-3 py-2.5 text-right">{t.events}</td>
                    <td className="tnum px-5 py-2.5 text-right font-semibold">{fmtNum(t.participants)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  );
}
