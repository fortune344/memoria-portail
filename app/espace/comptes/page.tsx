import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { user } from "@/db/schema";
import { listCommunities } from "@/lib/data";
import { toggleUser } from "@/lib/actions/users";
import { PageHeader, Badge } from "@/components/ui";
import { CreateUserForm, ResetPasswordButton } from "@/components/UserForms";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Comptes" };

export default async function ComptesPage() {
  const me = await requireAdmin();
  const [users, comms] = await Promise.all([db.select().from(user).orderBy(asc(user.role), asc(user.name)), listCommunities()]);
  const cname = new Map(comms.map((c) => [c.id, c.name]));
  return (
    <div className="rise max-w-5xl">
      <PageHeader kicker="Accès" title="Comptes" description="Pas d'inscription libre : l'Institut crée chaque compte et peut le désactiver à tout moment (déconnexion immédiate)." />
      <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
        <ul className="card divide-y divide-line">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[15px] font-medium">{u.name} {!u.active && <Badge tone="crit">désactivé</Badge>}</p>
                <p className="text-[13px] text-ink-2">{u.email}</p>
                <p className="mt-1 text-[12px] text-ink-3">
                  {u.role === "admin" ? "Admin Institut" : `Responsable · ${cname.get(u.communityId ?? "") ?? "—"}`} · créé le {fmtDate(u.createdAt)}
                </p>
              </div>
              {u.id !== me.id && (
                <div className="flex flex-col items-end gap-1">
                  <form action={toggleUser}>
                    <input type="hidden" name="id" value={u.id} />
                    <button className={u.active ? "btn-danger btn-sm" : "btn-ghost btn-sm"}>{u.active ? "Désactiver" : "Réactiver"}</button>
                  </form>
                  <ResetPasswordButton id={u.id} />
                </div>
              )}
            </li>
          ))}
        </ul>
        <CreateUserForm communities={comms.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
    </div>
  );
}
