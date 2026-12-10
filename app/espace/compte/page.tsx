import { requireUser } from "@/lib/authz";
import { isProtectedDemoAccount } from "@/lib/demo";
import { PageHeader } from "@/components/ui";
import { PasswordForm } from "@/components/PasswordForm";

export const metadata = { title: "Mon compte" };

export default async function ComptePage({ searchParams }: { searchParams: Promise<{ modifie?: string }> }) {
  const u = await requireUser();
  const { modifie } = await searchParams;
  const role = u.role === "admin" ? "Admin Institut" : "Responsable communauté";

  if (u.mustChangePassword) {
    return (
      <>
        <PageHeader
          kicker="Première connexion"
          title="Choisissez votre mot de passe"
          description={`Bienvenue, ${u.name}. Saisissez le mot de passe provisoire reçu de l'Institut, puis choisissez le vôtre : personne d'autre ne le connaîtra.`}
        />
        <PasswordForm first />
        <p className="mt-4 text-[13px] text-ink-2">L&apos;espace de gestion s&apos;ouvre dès que le mot de passe est enregistré.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader kicker="Mon compte" title={u.name} description={`${u.email} · ${role}`} />
      {modifie && (
        <p role="status" className="mb-4 max-w-md rounded-lg border border-good/30 bg-good/10 p-3 text-[14px] text-good-ink">
          ✓ Mot de passe modifié. Vos autres sessions ont été fermées.
        </p>
      )}
      {isProtectedDemoAccount(u.email) ? (
        <p className="card max-w-md p-5 text-[14px] text-ink-2">
          Compte de démonstration : son mot de passe reste celui affiché sur la page de connexion, pour que chacun puisse entrer.
        </p>
      ) : (
        <PasswordForm />
      )}
      <p className="mt-4 max-w-md text-[13px] text-ink-2">
        Vos données de compte (nom, e-mail, rôle) sont gérées par l&apos;Institut. Pour les faire rectifier ou supprimer, adressez-vous à un administrateur.
      </p>
    </>
  );
}
