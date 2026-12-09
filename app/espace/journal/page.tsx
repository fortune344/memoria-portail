import { desc, like, and, gte, sql, type SQL } from "drizzle-orm";
import { requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { auditLog } from "@/db/schema";
import { PageHeader, Badge } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";

export const metadata = { title: "Journal d'audit" };

const FAMILIES: Record<string, string> = {
  "": "Toutes les actions",
  "auth.": "Connexions",
  "convention.": "Conventions",
  "referent.": "Données personnelles",
  "access.": "Accès refusés",
  "ai.": "Usages de l'IA",
  "export.": "Exports",
  "user.": "Comptes",
};

const tone = (a: string) =>
  a.startsWith("access.denied") || a === "auth.failed" ? "crit" : a.startsWith("convention.") || a.startsWith("referent.") ? "warn" : a.startsWith("ai.") ? "info" : "neutral";

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ famille?: string; jours?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const fam = sp.famille && sp.famille in FAMILIES ? sp.famille : "";
  const days = Number(sp.jours) || 30;
  const where: SQL[] = [gte(auditLog.at, new Date(Date.now() - days * 86400000))];
  if (fam) where.push(like(auditLog.action, `${fam}%`));
  const [rows, [{ n }]] = await Promise.all([
    db.select().from(auditLog).where(and(...where)).orderBy(desc(auditLog.at)).limit(300),
    db.select({ n: sql<number>`count(*)::int` }).from(auditLog),
  ]);
  return (
    <div className="rise">
      <PageHeader
        kicker="Sécurité"
        title="Journal d'audit"
        description={`Traçabilité des actions sensibles · ${n} entrées au total · journal en ajout seul (aucune modification possible depuis l'interface).`}
      />
      <form className="card mb-4 flex flex-wrap gap-2 p-3">
        <select name="famille" defaultValue={fam} className="field w-auto" aria-label="Type d'action">
          {Object.entries(FAMILIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="jours" defaultValue={String(days)} className="field w-auto" aria-label="Période">
          <option value="1">24 heures</option>
          <option value="7">7 jours</option>
          <option value="30">30 jours</option>
          <option value="365">12 mois</option>
        </select>
        <button className="btn-primary">Filtrer</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead className="border-b border-line bg-plane text-[12px] uppercase tracking-wider text-ink-3">
            <tr>
              <th className="px-5 py-2.5 font-semibold">Date</th>
              <th className="px-3 py-2.5 font-semibold">Action</th>
              <th className="px-3 py-2.5 font-semibold">Détail</th>
              <th className="px-3 py-2.5 font-semibold">Par</th>
              <th className="px-5 py-2.5 font-semibold">IP (tronquée)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="tnum whitespace-nowrap px-5 py-2.5 text-ink-2">{fmtDateTime(r.at)}</td>
                <td className="px-3 py-2.5"><Badge tone={tone(r.action)}>{r.action}</Badge></td>
                <td className="px-3 py-2.5">{r.summary}</td>
                <td className="px-3 py-2.5 text-ink-2">{r.actorEmail ?? "—"}{r.actorRole && <span className="block text-[12px] text-ink-3">{r.actorRole}</span>}</td>
                <td className="tnum px-5 py-2.5 text-ink-3">{r.ip ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-5 text-[14px] text-ink-2">Aucune entrée sur la période.</p>}
      </div>
    </div>
  );
}
