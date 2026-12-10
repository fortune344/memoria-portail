import { notFound } from "next/navigation";
import { getConvention } from "@/lib/conventions";
import { listCommunities } from "@/lib/data";
import { updateConvention } from "@/lib/actions/conventions";
import { ConventionForm } from "@/components/ConventionForm";
import { PageHeader, BackLink } from "@/components/ui";

export default async function EditConvention({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getConvention(id);
  if (!c) notFound();
  const comms = await listCommunities();
  const initial = Object.fromEntries(
    ["reference", "communityId", "title", "object", "signedOn", "startsOn", "endsOn", "renewal", "noticeDays", "amountFcfa", "obligationsIft", "obligationsCommunity", "commitmentEventsPerYear", "signatoryIft", "signatoryCommunity", "terminatedOn", "notes"].map((k) => [
      k,
      (c as Record<string, unknown>)[k] == null ? "" : String((c as Record<string, unknown>)[k]),
    ]),
  );
  return (
    <div className="rise max-w-4xl">
      <BackLink href={`/espace/conventions/${id}`}>{c.reference}</BackLink>
      <PageHeader title="Modifier la convention" />
      <ConventionForm action={updateConvention.bind(null, id)} initial={initial} communities={comms.map((x) => ({ id: x.id, name: x.name }))} submitLabel="Enregistrer" aiAvailable={false} showScan={false} />
    </div>
  );
}
