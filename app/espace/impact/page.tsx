import Link from "next/link";
import { requireUser } from "@/lib/authz";
import { getStats, listCommunities, getCommunity } from "@/lib/data";
import { notionConfig } from "@/lib/notion";
import { PageHeader, Card, CardTitle, StatTile } from "@/components/ui";
import { MonthlyColumns, ShareMeter, CommunityBars } from "@/components/charts";
import { BilanGenerator } from "@/components/BilanGenerator";
import { fmtNum, fmtDate, pct, EVENT_TYPES } from "@/lib/format";

export const metadata = { title: "Impact & bilans" };

type SP = { du?: string; au?: string; communaute?: string };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default async function ImpactPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const isAdmin = u.role === "admin";
  const now = new Date();
  const y = now.getUTCFullYear();
  const from = sp.du && ISO.test(sp.du) ? sp.du : `${y}-01-01`;
  const to = sp.au && ISO.test(sp.au) ? sp.au : now.toISOString().slice(0, 10);
  const communityId = isAdmin ? sp.communaute || undefined : (u.communityId ?? "∅");
  const [stats, comms, community] = await Promise.all([
    getStats({ communityId, from: new Date(from + "T00:00:00Z"), to: new Date(to + "T23:59:59Z") }),
    isAdmin ? listCommunities() : Promise.resolve([]),
    communityId ? getCommunity(communityId) : Promise.resolve(null),
  ]);
  const scopeName = community?.name ?? "Toutes les communautés";
  const presets = [
    { label: `Année ${y}`, du: `${y}-01-01`, au: to },
    { label: `Année ${y - 1}`, du: `${y - 1}-01-01`, au: `${y - 1}-12-31` },
    { label: "12 derniers mois", du: new Date(Date.UTC(y - 1, now.getUTCMonth(), now.getUTCDate() + 1)).toISOString().slice(0, 10), au: to },
    { label: "Semestre en cours", du: `${y}-${now.getUTCMonth() < 6 ? "01" : "07"}-01`, au: to },
  ];
  const q = (p: { du: string; au: string }) => `?du=${p.du}&au=${p.au}${sp.communaute ? `&communaute=${sp.communaute}` : ""}`;

  return (
    <div className="rise space-y-5">
      <PageHeader kicker="Mesure d'impact" title="Impact & bilans" description={`${scopeName} · du ${fmtDate(from)} au ${fmtDate(to)}`} />

      <form className="card flex flex-wrap items-end gap-3 p-3 print:hidden">
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <Link key={p.label} href={q(p)} className={`rounded-full border px-3 py-1.5 text-[13px] ${p.du === from && p.au === to ? "border-ink bg-ink text-white" : "border-line-2 bg-white hover:border-ink"}`}>{p.label}</Link>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-end gap-2">
          <div><label className="label" htmlFor="du">Du</label><input id="du" name="du" type="date" defaultValue={from} className="field py-1.5" /></div>
          <div><label className="label" htmlFor="au">Au</label><input id="au" name="au" type="date" defaultValue={to} className="field py-1.5" /></div>
          {isAdmin && (
            <div>
              <label className="label" htmlFor="communaute">Périmètre</label>
              <select id="communaute" name="communaute" defaultValue={sp.communaute ?? ""} className="field py-1.5">
                <option value="">Toutes les communautés</option>
                {comms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
          <button className="btn-primary">Appliquer</button>
        </div>
      </form>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Participants" value={fmtNum(stats.participants)} hint={`${stats.eventsDone} événements réalisés`} />
        <StatTile label="Jeunes 15–35 ans" value={fmtNum(stats.youth)} hint={`${pct(stats.youth, stats.participants)} % des participants`} />
        <StatTile label="Femmes" value={fmtNum(stats.women)} hint={`${pct(stats.women, stats.participants)} % des participants`} />
        <StatTile label="Communautés actives" value={String(stats.activeCommunities)} hint={`CR disponibles : ${stats.reportCoverage} %`} />
      </div>

      <BilanGenerator from={from} to={to} communityId={communityId === "∅" ? undefined : communityId} scopeName={scopeName} notion={isAdmin && notionConfig().pages} />

      <div className="grid items-start gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardTitle aside="participants / mois">Fréquentation</CardTitle>
          <div className="px-3 pb-4 sm:px-5"><MonthlyColumns data={stats.months} /></div>
        </Card>
        <Card>
          <CardTitle>Public touché</CardTitle>
          <div className="space-y-5 px-5 pb-5">
            <ShareMeter label="Jeunes (15–35 ans)" part={stats.youth} total={stats.participants} />
            <ShareMeter label="Femmes" part={stats.women} total={stats.participants} color="#6a4ce2" track="#e4defb" />
          </div>
        </Card>
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {isAdmin && !communityId && (
          <Card>
            <CardTitle>Participants par communauté</CardTitle>
            <div className="px-5 pb-5"><CommunityBars data={stats.communities} /></div>
          </Card>
        )}
        <Card>
          <CardTitle>Par format</CardTitle>
          <table className="w-full text-[14px]">
            <thead className="border-y border-line bg-plane text-[12px] uppercase tracking-wider text-ink-3">
              <tr><th className="px-5 py-2 text-left font-semibold">Format</th><th className="px-3 py-2 text-right font-semibold">Événements</th><th className="px-5 py-2 text-right font-semibold">Participants</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {stats.types.map((t) => (
                <tr key={t.type}><td className="px-5 py-2.5">{EVENT_TYPES[t.type]}</td><td className="tnum px-3 py-2.5 text-right">{t.events}</td><td className="tnum px-5 py-2.5 text-right font-semibold">{fmtNum(t.participants)}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card className="print:hidden">
        <CardTitle>Exporter les données</CardTitle>
        <div className="flex flex-wrap gap-2 px-5 pb-5">
          <a className="btn-ghost btn-sm" href={`/api/export/evenements?format=csv${communityId && communityId !== "∅" ? `&communaute=${communityId}` : ""}`}>Tableur CSV (Excel, import Notion)</a>
          <a className="btn-ghost btn-sm" href={`/api/export/evenements?format=md${communityId && communityId !== "∅" ? `&communaute=${communityId}` : ""}`}>Archive Markdown (Notion, Word)</a>
        </div>
      </Card>
    </div>
  );
}
