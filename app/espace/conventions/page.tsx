import Link from "next/link";
import { listConventions, STATE_LABEL, type ConventionRow } from "@/lib/conventions";
import { aiEnabled, conventionsAiAllowed } from "@/lib/ai";
import { PageHeader, Card, CardTitle, Badge, Dot, Empty } from "@/components/ui";
import { ConventionTimeline } from "@/components/charts";
import { CommitmentMeter } from "@/components/CommitmentMeter";
import { fmtDate, fmtDateShort, fmtFcfa, RENEWAL, todayISO } from "@/lib/format";

export const metadata = { title: "Conventions" };

const tone = (s: string) => (s === "active" ? "good" : s === "a_renouveler" ? "warn" : s === "expiree" ? "crit" : "neutral") as "good" | "warn" | "crit" | "neutral";
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

/** Ce qu'il faut décider, en une ligne : l'urgence d'abord, puis le mode de renouvellement et le montant. */
function decisionLine(c: ConventionRow) {
  const when =
    c.state === "expiree"
      ? `expirée depuis ${c.daysLeft === -1 ? "1 jour" : `${-c.daysLeft} j`}`
      : c.daysToDeadline < 0
        ? `préavis dépassé de ${-c.daysToDeadline} j · fin le ${fmtDateShort(c.endsOn)}`
        : `date limite de préavis le ${fmtDateShort(c.deadline)} (${c.daysToDeadline === 0 ? "aujourd'hui" : `dans ${c.daysToDeadline} j`})`;
  return [when, lower(RENEWAL[c.renewal]), c.amountFcfa != null ? fmtFcfa(c.amountFcfa) : null].filter(Boolean).join(" · ");
}

function PreavisCell({ c }: { c: ConventionRow }) {
  if (c.state === "resiliee") return <>—</>;
  const late = c.daysToDeadline < 0;
  return (
    <>
      {fmtDate(c.deadline)}
      {c.state !== "expiree" && (
        <span className={`block text-[12px] ${late ? "font-semibold text-warn" : "text-ink-3"}`}>
          {late ? `dépassé de ${-c.daysToDeadline} j` : c.daysToDeadline === 0 ? "aujourd'hui" : `dans ${c.daysToDeadline} j`}
        </span>
      )}
    </>
  );
}

export default async function ConventionsPage() {
  const [list, aiScan] = await Promise.all([listConventions(), conventionsAiAllowed()]);
  const scanIa = aiScan && aiEnabled();
  const today = todayISO();
  const inForce = list.filter((c) => c.state === "active" || c.state === "a_renouveler");
  const valued = inForce.reduce((a, c) => a + (c.amountFcfa ?? 0), 0);
  const decide = list
    .filter((c) => c.state === "expiree" || c.state === "a_renouveler")
    .sort((a, b) => (a.state === "expiree" ? 0 : 1) - (b.state === "expiree" ? 0 : 1) || a.daysToDeadline - b.daysToDeadline);

  const minStart = list.reduce((m, c) => (c.startsOn < m ? c.startsOn : m), "9999");
  const maxEnd = list.reduce((m, c) => (c.endsOn > m ? c.endsOn : m), "0000");
  const from = `${minStart.slice(0, 4)}-01-01`;
  const to = `${Number(maxEnd.slice(0, 4)) + 1}-01-01`;

  const summary = [
    plural(list.length, "convention", "conventions"),
    `${inForce.length} en vigueur`,
    valued > 0 ? `${(valued / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M FCFA valorisés` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="rise space-y-5">
      <PageHeader
        kicker="Registre confidentiel · admins uniquement · chaque consultation est journalisée"
        title="Conventions"
        description={summary}
        actions={
          <Link href="/espace/conventions/nouvelle" className="btn-primary">
            + Nouvelle convention{scanIa && <span className="font-normal text-white/60">· scan IA</span>}
          </Link>
        }
      />

      {list.length === 0 ? (
        <Empty title="Aucune convention enregistrée" action={<Link href="/espace/conventions/nouvelle" className="btn-primary">Enregistrer la première</Link>}>
          Numérisez une convention papier ou saisissez-la : Mémoria suit ses échéances et l&apos;engagement de la communauté.
        </Empty>
      ) : (
        <>
          {decide.length > 0 && (
            <Card className="overflow-hidden">
              <CardTitle aside={plural(decide.length, "convention", "conventions")}>À décider</CardTitle>
              <ul className="divide-y divide-line border-t border-line">
                {decide.map((c) => {
                  const expired = c.state === "expiree";
                  return (
                    <li key={c.id} className="flex items-start gap-3 px-5 py-3.5 sm:items-center">
                      <span
                        aria-hidden
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-md text-[13px] font-bold ${expired ? "bg-crit-soft text-crit" : "bg-warn-soft text-warn"}`}
                      >
                        {expired ? "!" : "▲"}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <div className="min-w-0">
                          <p className="text-[14.5px]">
                            <b className="font-semibold">{c.communityName}</b> · <span className="whitespace-nowrap">{c.reference}</span>
                            <span className="sr-only"> — {STATE_LABEL[c.state]}</span>
                          </p>
                          <p className="text-[13px] text-ink-2">{decisionLine(c)}</p>
                        </div>
                        <Link
                          href={expired ? `/espace/conventions/${c.id}/modifier` : `/espace/conventions/${c.id}`}
                          className="btn-ghost btn-sm shrink-0 self-start sm:self-auto"
                          aria-label={`${expired ? "Renouveler ou clore" : "Ouvrir"} la convention ${c.reference}`}
                        >
                          {expired ? "Renouveler ou clore" : "Ouvrir"}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card>
            <CardTitle aside={`${from.slice(0, 4)} → ${Number(to.slice(0, 4)) - 1} · hachures = préavis`}>Frise des échéances</CardTitle>
            <div className="px-5 pb-5">
              <ConventionTimeline
                from={from}
                to={to}
                items={list.map((c) => ({ id: c.id, reference: c.reference, communityName: c.communityName, color: c.communityColor, startsOn: c.startsOn, endsOn: c.endsOn, deadline: c.deadline, state: c.state, stateLabel: STATE_LABEL[c.state] }))}
              />
            </div>
          </Card>

          {/* Écran large : tableau. Mobile : une fiche par convention. */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[14px]">
                <thead className="border-b border-line text-[11.5px] uppercase tracking-[.12em] text-ink-3">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Référence</th>
                    <th className="px-3 py-3 font-semibold">Communauté</th>
                    <th className="px-3 py-3 font-semibold">Échéance</th>
                    <th className="px-3 py-3 font-semibold">Préavis</th>
                    <th className="px-3 py-3 font-semibold">Engagement</th>
                    <th className="px-3 py-3 text-right font-semibold">Montant</th>
                    <th className="px-5 py-3 font-semibold">État</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((c) => (
                    <tr key={c.id} className="align-top hover:bg-plane">
                      <td className="px-5 py-3.5">
                        <Link href={`/espace/conventions/${c.id}`} className="font-semibold hover:underline">{c.reference}</Link>
                        {c.aiExtracted && <span className="ml-1.5 text-[11px] text-[#6a4ce2]" title="Saisie assistée par IA">✦</span>}
                      </td>
                      <td className="px-3 py-3.5"><span className="flex items-center gap-2"><Dot color={c.communityColor} size={8} />{c.communityName}</span></td>
                      <td className="tnum px-3 py-3.5">{fmtDate(c.endsOn)}<span className="block text-[12px] text-ink-3">{RENEWAL[c.renewal]}</span></td>
                      <td className="tnum px-3 py-3.5"><PreavisCell c={c} /></td>
                      <td className="px-3 py-3.5">{c.commitment ? <CommitmentMeter c={c.commitment} today={today} compact /> : <span className="text-ink-3">—</span>}</td>
                      <td className="tnum px-3 py-3.5 text-right">{c.amountFcfa != null ? new Intl.NumberFormat("fr-FR").format(c.amountFcfa) : "—"}</td>
                      <td className="px-5 py-3.5"><Badge tone={tone(c.state)}>{STATE_LABEL[c.state]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-line px-5 py-2.5 text-[12px] text-ink-3">Montants en FCFA. Engagement : événements réalisés par la communauté, d&apos;une date anniversaire de la prise d&apos;effet à la suivante.</p>
          </Card>

          <ul className="space-y-3 md:hidden">
            {list.map((c) => (
              <li key={c.id}>
                <Link href={`/espace/conventions/${c.id}`} className="card block px-4 py-3.5 hover:bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{c.reference}{c.aiExtracted && <span className="ml-1.5 text-[11px] text-[#6a4ce2]" aria-label="saisie assistée par IA">✦</span>}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-[13.5px] text-ink-2"><Dot color={c.communityColor} size={8} />{c.communityName}</p>
                    </div>
                    <Badge tone={tone(c.state)}>{STATE_LABEL[c.state]}</Badge>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
                    <div><dt className="text-ink-3">Échéance</dt><dd className="tnum">{fmtDate(c.endsOn)}</dd></div>
                    <div><dt className="text-ink-3">Préavis</dt><dd className="tnum"><PreavisCell c={c} /></dd></div>
                  </dl>
                  {c.commitment && <div className="mt-3"><CommitmentMeter c={c.commitment} today={today} compact /></div>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
