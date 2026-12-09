import { requireUser } from "@/lib/authz";
import { PageHeader } from "@/components/ui";
import { PasswordForm } from "@/components/PasswordForm";

export default async function ComptePage({ searchParams }: { searchParams: Promise<{ modifie?: string }> }) {
  const u = await requireUser();
  const { modifie } = await searchParams;
  return (
    <>
      <PageHeader kicker="Mon compte" title={u.name} description={`${u.email} · ${u.role === "admin" ? "Admin Institut" : "Responsable communauté"}`} />
      {modifie && (
        <p role="status" className="mb-4 max-w-md rounded-lg border border-good/30 bg-good/10 p-3 text-[14px] text-good-ink">
          ✓ Mot de passe modifié. Vos autres sessions ont été fermées.
        </p>
      )}
      <PasswordForm />
      <p className="mt-4 max-w-md text-[13px] text-ink-2">
        Vos données de compte (nom, e-mail, rôle) sont gérées par l&apos;Institut. Pour les faire rectifier ou supprimer, adressez-vous à un administrateur.
      </p>
    </>
  );
}
