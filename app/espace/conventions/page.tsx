import Link from "next/link";
import { listConventions, STATE_LABEL } from "@/lib/conventions";
import { PageHeader, Card, CardTitle, Badge, Dot, StatTile } from "@/components/ui";
import { ConventionTimeline } from "@/components/charts";
import { fmtDate, fmtFcfa, RENEWAL } from "@/lib/format";

export const metadata = { title: "Conventions" };

const tone = (s: string) => (s === "active" ? "good" : s === "a_renouveler" ? "warn" : s === "expiree" ? "crit" : "neutral") as "good" | "warn" | "crit" | "neutral";

export default async function ConventionsPage() {
  const list = await listConventions();
  const active = list.filter((c) => c.state === "active" || c.state === "a_renouveler");
  const minStart = list.reduce((m, c) => (c.startsOn < m ? c.startsOn : m), "9999");
  const maxEnd = list.reduce((m, c) => (c.endsOn > m ? c.endsOn : m), "0000");
  const from = `${minStart.slice(0, 4)}-01-01`;
  const to = `${Number(maxEnd.slice(0, 4)) + 1}-01-01`;
  const total = active.reduce((a, c) => a + (c.amountFcfa ?? 0), 0);

  return (
    <div className="rise space-y-5">
      <PageHeader
        kicker="Registre confidentiel · admins uniquement"
        title="Conventions"
        description="Conventions signées avec les communautés, échéances et préavis."
        actions={<Link href="/espace/conventions/nouvelle" className="btn-primary">+ Nouvelle convention</Link>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="En vigueur" value={String(active.length)} hint={`sur ${list.length} conventions`} />
        <StatTile label="Échéance proche" value={String(list.filter((c) => c.state === "a_renouveler").length)} hint="préavis bientôt atteint" />
        <StatTile label="Expirées" value={String(list.filter((c) => c.state === "expiree").length)} hint="à renouveler ou clore" />
        <StatTile label="Valorisation en cours" value={`${(total / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M`} hint="FCFA" />
      </div>

      <Card>
        <CardTitle>Frise des échéances</CardTitle>
        <div className="px-5 pb-5">
          <ConventionTimeline
            from={from}
            to={to}
            items={list.map((c) => ({ id: c.id, reference: c.reference, communityName: c.communityName, color: c.communityColor, startsOn: c.startsOn, endsOn: c.endsOn, deadline: c.deadline, state: c.state, stateLabel: STATE_LABEL[c.state] }))}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead className="border-b border-line bg-plane text-[12px] uppercase tracking-wider text-ink-3">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Référence</th>
                <th className="px-3 py-2.5 font-semibold">Communauté</th>
                <th className="px-3 py-2.5 font-semibold">Échéance</th>
                <th className="px-3 py-2.5 font-semibold">Date limite préavis</th>
                <th className="px-3 py-2.5 font-semibold">Montant</th>
                <th className="px-5 py-2.5 font-semibold">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((c) => (
                <tr key={c.id} className="hover:bg-plane">
                  <td className="px-5 py-3"><Link href={`/espace/conventions/${c.id}`} className="font-medium hover:underline">{c.reference}</Link>{c.aiExtracted && <span className="ml-1.5 text-[11px] text-[#6a4ce2]" title="Saisie assistée par IA">✦</span>}</td>
                  <td className="px-3 py-3"><span className="flex items-center gap-2"><Dot color={c.communityColor} size={8} />{c.communityName}</span></td>
                  <td className="tnum px-3 py-3">{fmtDate(c.endsOn)}<span className="block text-[12px] text-ink-3">{RENEWAL[c.renewal]}</span></td>
                  <td className="tnum px-3 py-3">{c.state === "resiliee" ? "—" : fmtDate(c.deadline)}{c.state !== "resiliee" && c.state !== "expiree" && <span className="block text-[12px] text-ink-3">{c.daysToDeadline >= 0 ? `dans ${c.daysToDeadline} j` : `dépassée de ${-c.daysToDeadline} j`}</span>}</td>
                  <td className="tnum px-3 py-3">{fmtFcfa(c.amountFcfa)}</td>
                  <td className="px-5 py-3"><Badge tone={tone(c.state)}>{STATE_LABEL[c.state]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
