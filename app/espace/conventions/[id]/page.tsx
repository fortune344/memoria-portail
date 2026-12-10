import Link from "next/link";
import { notFound } from "next/navigation";
import { getConvention, STATE_LABEL } from "@/lib/conventions";
import { deleteConvention } from "@/lib/actions/conventions";
import { audit, requireAdmin } from "@/lib/authz";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CommitmentMeter } from "@/components/CommitmentMeter";
import { Card, CardTitle, Badge, BackLink } from "@/components/ui";
import { fmtDate, fmtFcfa, fmtDateTime, RENEWAL, todayISO } from "@/lib/format";
import { renderMarkdown } from "@/lib/markdown";

const tone = (s: string) => (s === "active" ? "good" : s === "a_renouveler" ? "warn" : s === "expiree" ? "crit" : "neutral") as "good" | "warn" | "crit" | "neutral";

export default async function ConventionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireAdmin();
  const c = await getConvention(id);
  if (!c) notFound();
  await audit(u, "convention.view", { entityType: "convention", entityId: id, summary: `Consultation de la convention ${c.reference}` });
  const progress = Math.min(100, Math.max(0, ((Date.now() - Date.parse(c.startsOn)) / (Date.parse(c.endsOn) - Date.parse(c.startsOn))) * 100));

  const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
    <div className="grid grid-cols-[150px_1fr] gap-3 border-b border-line py-2.5 text-[14px] last:border-0">
      <dt className="text-ink-2">{k}</dt>
      <dd>{children}</dd>
    </div>
  );

  return (
    <div className="rise max-w-4xl space-y-4">
      <BackLink href="/espace/conventions">Conventions</BackLink>
      <header className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge tone={tone(c.state)}>{STATE_LABEL[c.state]}</Badge>
              <Badge>{c.reference}</Badge>
              {c.aiExtracted && <Badge tone="info">✦ saisie assistée par IA</Badge>}
            </div>
            <h1 className="display text-[28px] leading-tight">{c.title}</h1>
            <p className="mt-1 text-[15px] text-ink-2">
              avec <Link href={`/espace/communautes/${c.communityId}`} className="font-medium text-ink hover:underline">{c.communityName}</Link>
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href={`/espace/conventions/${c.id}/modifier`} className="btn-primary btn-sm">Modifier</Link>
            {c.state !== "resiliee" && c.state !== "expiree" && (
              <a href={`/api/conventions/${c.id}/agenda`} className="btn-ghost btn-sm" title="Date limite de préavis et échéance, en fichier .ics">
                Ajouter à mon agenda
              </a>
            )}
            <form action={deleteConvention}>
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton message={`Supprimer définitivement la convention ${c.reference} ?`} className="btn-danger btn-sm">Supprimer</ConfirmButton>
            </form>
          </div>
        </div>
        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-[12px] text-ink-2"><span>{fmtDate(c.startsOn)}</span><span>{fmtDate(c.endsOn)}</span></div>
          <div className="h-2 rounded-full bg-[#ecebe7]"><div className="h-full rounded-full bg-ink" style={{ width: `${progress}%` }} /></div>
          <p className="mt-2 text-[14px]">
            {c.state === "resiliee"
              ? `Résiliée le ${fmtDate(c.terminatedOn)}.`
              : c.state === "expiree"
                ? <span className="text-crit-ink">■ Expirée depuis {-c.daysLeft} jours.</span>
                : <>Échéance dans <strong>{c.daysLeft} jours</strong> · décision de renouvellement à prendre avant le <strong>{fmtDate(c.deadline)}</strong>{c.daysToDeadline < 0 && <span className="text-crit-ink"> (date limite dépassée)</span>}.</>}
          </p>
        </div>
      </header>

      {c.commitment && (
        <Card>
          <CardTitle aside={`du ${fmtDate(c.commitment.periodStart)} au ${fmtDate(c.commitment.periodEnd)}`}>Engagement de la communauté</CardTitle>
          <div className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-md flex-1">
              <CommitmentMeter c={c.commitment} today={todayISO()} />
            </div>
            <Link
              href={`/espace/evenements?communaute=${c.communityId}&du=${c.commitment.periodStart}&au=${c.commitment.periodEnd}&statut=realise`}
              className="text-[13px] text-ink-2 underline underline-offset-2 hover:text-ink"
            >
              Voir les événements comptés
            </Link>
          </div>
        </Card>
      )}

      <Card>
        <dl className="px-5 py-2">
          <Row k="Objet">{c.object || "—"}</Row>
          <Row k="Signée le">{fmtDate(c.signedOn)}</Row>
          <Row k="Renouvellement">{RENEWAL[c.renewal]} · préavis {c.noticeDays} jours</Row>
          <Row k="Montant / valorisation">{fmtFcfa(c.amountFcfa)}</Row>
          <Row k="Signataires">{[c.signatoryIft, c.signatoryCommunity].filter(Boolean).join(" · ") || "—"}</Row>
        </dl>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        <Card><CardTitle>Engagements de l&apos;Institut</CardTitle><div className="prose-memoria px-5 pb-5" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.obligationsIft || "—") }} /></Card>
        <Card><CardTitle>Engagements de la communauté</CardTitle><div className="prose-memoria px-5 pb-5" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.obligationsCommunity || "—") }} /></Card>
      </div>
      {c.notes && <Card><CardTitle>Notes internes</CardTitle><p className="px-5 pb-5 text-[14px]">{c.notes}</p></Card>}
      <Card>
        <CardTitle aside="🔒 servi aux seuls admins, chaque ouverture est journalisée">Documents</CardTitle>
        {c.files.length === 0 ? (
          <p className="px-5 pb-5 text-[14px] text-ink-2">Aucun scan. <Link href={`/espace/conventions/${c.id}/modifier`} className="underline">Ajouter</Link></p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {c.files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[14px]">
                <span className="truncate">{f.fileName}</span>
                <a href={`/api/conventions/fichier/${f.id}`} target="_blank" className="btn-ghost btn-sm" rel="noreferrer">Ouvrir</a>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-[12px] text-ink-3">Enregistrée le {fmtDateTime(c.createdAt)} · modifiée le {fmtDateTime(c.updatedAt)}</p>
    </div>
  );
}
