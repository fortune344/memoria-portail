import { requireAdmin } from "@/lib/authz";
import { listAccounts, type AccountRow } from "@/lib/accounts";
import { listCommunities } from "@/lib/data";
import { PageHeader, Badge } from "@/components/ui";
import { CreateUserForm, ResetPasswordButton, ToggleUserButton } from "@/components/UserForms";
import { fmtRelativeDay } from "@/lib/format";

export const metadata = { title: "Comptes" };

export default async function ComptesPage() {
  const me = await requireAdmin();
  const [accounts, comms] = await Promise.all([listAccounts(), listCommunities()]);
  const admins = accounts.filter((a) => a.role === "admin").length;
  const now = new Date();
  const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

  return (
    <div className="rise max-w-5xl">
      <PageHeader
        kicker="Administration"
        title="Comptes"
        description={`${plural(accounts.length, "compte")} · ${plural(admins, "admin")} · ${plural(accounts.length - admins, "responsable")} · aucune inscription libre`}
        actions={<a href="#nouveau" className="btn-primary btn-sm">+ Nouveau compte</a>}
      />

      <div className="card overflow-hidden">
        <table className="hidden w-full text-[14px] md:table">
          <thead>
            <tr className="border-b border-line text-left text-[11.5px] font-semibold uppercase tracking-[.1em] text-ink-3">
              <th scope="col" className="px-5 py-3 font-semibold">Nom</th>
              <th scope="col" className="px-3 py-3 font-semibold">Rôle</th>
              <th scope="col" className="px-3 py-3 font-semibold">Périmètre</th>
              <th scope="col" className="px-3 py-3 font-semibold">Dernière connexion</th>
              <th scope="col" className="px-5 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {accounts.map((a) => (
              <tr key={a.id} className={a.active ? "" : "text-ink-3"}>
                <td className="px-5 py-3.5">
                  <p className={`font-semibold ${a.active ? "text-ink" : ""}`}>{a.name}</p>
                  <p className="text-[13px] text-ink-2">{a.email}</p>
                </td>
                <td className="px-3 py-3.5">{a.role === "admin" ? "Admin" : "Responsable"}</td>
                <td className="px-3 py-3.5"><Scope a={a} /></td>
                <td className="px-3 py-3.5"><LastLogin a={a} now={now} /></td>
                <td className="px-5 py-3.5">
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Actions a={a} me={me.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="divide-y divide-line md:hidden">
          {accounts.map((a) => (
            <li key={a.id} className={`px-4 py-4 ${a.active ? "" : "text-ink-3"}`}>
              <p className={`font-semibold ${a.active ? "text-ink" : ""}`}>{a.name}</p>
              <p className="text-[13px] text-ink-2">{a.email}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                {a.role === "admin" ? "Admin" : "Responsable"} <span aria-hidden>·</span> <Scope a={a} />
              </p>
              <p className="mt-1 text-[13px]">
                <span className="text-ink-3">Dernière connexion : </span>
                <LastLogin a={a} now={now} />
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Actions a={a} me={me.id} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-[12.5px] text-ink-3">
        Désactiver ferme immédiatement toutes les sessions de la personne. Tout est inscrit au journal.
      </p>

      <section id="nouveau" className="mt-8 max-w-2xl scroll-mt-6">
        <CreateUserForm communities={comms.map((c) => ({ id: c.id, name: c.name }))} />
      </section>
    </div>
  );
}

function Scope({ a }: { a: AccountRow }) {
  if (a.role === "admin") return <span>Tout le portail</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="inline-block h-2 w-2 rounded-full" style={{ background: a.communityColor ?? "#999" }} />
      {a.communityName ?? "—"}
    </span>
  );
}

function LastLogin({ a, now }: { a: AccountRow; now: Date }) {
  const when = a.lastLogin ? fmtRelativeDay(a.lastLogin, now) : "jamais";
  if (a.mustChangePassword) return <Badge tone="warn">{when} · mot de passe temporaire</Badge>;
  return <span>{when}</span>;
}

function Actions({ a, me }: { a: AccountRow; me: string }) {
  if (a.protectedDemo) return <Badge>démo protégée</Badge>;
  return (
    <>
      {!a.active && <Badge>désactivé</Badge>}
      {a.active && <ResetPasswordButton id={a.id} />}
      {a.id !== me && <ToggleUserButton id={a.id} active={a.active} />}
    </>
  );
}
