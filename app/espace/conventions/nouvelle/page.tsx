import { listCommunities } from "@/lib/data";
import { createConvention } from "@/lib/actions/conventions";
import { aiEnabled } from "@/lib/ai";
import { ConventionForm } from "@/components/ConventionForm";
import { PageHeader, BackLink } from "@/components/ui";

export const metadata = { title: "Nouvelle convention" };

export default async function NewConvention() {
  const comms = await listCommunities();
  const y = new Date().getUTCFullYear();
  return (
    <div className="rise max-w-4xl">
      <BackLink href="/espace/conventions">Conventions</BackLink>
      <PageHeader title="Nouvelle convention" description="Numérisez une convention papier existante ou saisissez une nouvelle convention." />
      <ConventionForm action={createConvention} initial={{ reference: `IFT-CONV-${y}-` }} communities={comms.map((c) => ({ id: c.id, name: c.name }))} submitLabel="Enregistrer la convention" aiAvailable={aiEnabled()} showScan />
    </div>
  );
}
