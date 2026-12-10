import { listCommunities } from "@/lib/data";
import { createConvention } from "@/lib/actions/conventions";
import { aiEnabled, aiProvider, conventionsAiAllowed } from "@/lib/ai";
import { ConventionForm } from "@/components/ConventionForm";
import { PageHeader, BackLink } from "@/components/ui";

export const metadata = { title: "Nouvelle convention" };

export default async function NewConvention() {
  const [comms, allowed] = await Promise.all([listCommunities(), conventionsAiAllowed()]);
  const y = new Date().getUTCFullYear();
  return (
    <div className="rise max-w-4xl">
      <BackLink href="/espace/conventions">Conventions</BackLink>
      <PageHeader
        title="Nouvelle convention"
        description={allowed ? "Numérisez une convention papier existante ou saisissez une nouvelle convention." : "Saisissez la convention ; le scan peut être joint au registre."}
      />
      <ConventionForm
        action={createConvention}
        initial={{ reference: `IFT-CONV-${y}-` }}
        communities={comms.map((c) => ({ id: c.id, name: c.name }))}
        submitLabel="Enregistrer la convention"
        aiAvailable={aiEnabled()}
        showScan
        scanBlocked={!allowed}
        freeTier={aiProvider() === "gemini"}
      />
    </div>
  );
}
