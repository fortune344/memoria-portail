import Link from "next/link";
import { and, asc, desc, eq, gte, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { auditLog, communities, events, user } from "@/db/schema";
import { Badge } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { actionLabel, auditSentence, watchItems } from "@/lib/audit-view";

export const metadata = { title: "Journal d'audit" };

const FAMILIES: Record<string, string> = {
  "": "Toutes les actions",
  "access.": "Accès refusés",
  "auth.": "Connexions",
  "convention.": "Conventions",
  "referent.": "Données personnelles",
  "user.": "Comptes",
  "event.": "Événements",
  "community.": "Communautés",
  "ai.": "Usages de l'IA",
  "export.": "Exports",
  "notion.": "Notion",
};
const QUICK = ["", "access.", "auth.", "convention."];
const PERIODS: Record<string, string> = { "1": "24 heures", "7": "7 jours", "30": "30 jours", "365": "12 mois" };
const WATCHED = ["access.denied", "auth.failed", "export.events", "export.notion", "convention.file_download", "convention.agenda"];
const LIMIT = 300;

const tone = (a: string) =>
  a === "access.denied" || a === "auth.failed"
    ? "crit"
    : a.startsWith("convention.") || a.startsWith("referent.")
      ? "warn"
      : a.startsWith("ai.")
        ? "info"
        : "neutral";

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ famille?: string; jours?: string; personne?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const fam = sp.famille && Object.hasOwn(FAMILIES, sp.famille) ? sp.famille : "";
  const jours = sp.jours && Object.hasOwn(PERIODS, sp.jours) ? sp.jours : "30";
  const personne = (sp.personne ?? "").trim().toLowerCase().slice(0, 200);
  const now = new Date();

  const where: SQL[] = [gte(auditLog.at, new Date(now.getTime() - Number(jours) * 86_400_000))];
  if (fam) where.push(like(auditLog.action, `${fam}%`));
  if (personne) {
    // Une personne : ses actions, et les échecs de connexion tentés avec son e-mail.
    where.push(or(eq(auditLog.actorEmail, personne), and(eq(auditLog.action, "auth.failed"), eq(auditLog.entityId, personne)))!);
  }
  const cols = {
    id: auditLog.id,
    at: auditLog.at,
    action: auditLog.action,
    actorEmail: auditLog.actorEmail,
    actorRole: auditLog.actorRole,
    actorName: user.name,
    entityType: auditLog.entityType,
    entityId: auditLog.entityId,
    summary: auditLog.summary,
    ip: auditLog.ip,
  };
  const [rows, [{ n: total }], [{ n: matching }], watchRows, people] = await Promise.all([
    db.select(cols).from(auditLog).leftJoin(user, eq(user.id, auditLog.actorId)).where(and(...where)).orderBy(desc(auditLog.at), desc(auditLog.id)).limit(LIMIT),
    db.select({ n: sql<number>`count(*)::int` }).from(auditLog),
    db.select({ n: sql<number>`count(*)::int` }).from(auditLog).where(and(...where)),
    db
      .select(cols)
      .from(auditLog)
      .leftJoin(user, eq(user.id, auditLog.actorId))
      .where(and(gte(auditLog.at, new Date(now.getTime() - 7 * 86_400_000)), inArray(auditLog.action, WATCHED))),
    db.select({ name: user.name, email: user.email }).from(user).orderBy(asc(user.name)),
  ]);
  // Noms des communautés et événements visés par un accès refusé, pour un encadré lisible.
  const targeted = (t: string) => [...new Set(watchRows.filter((r) => r.action === "access.denied" && r.entityType === t && r.entityId).map((r) => r.entityId!))];
  const [cNames, eNames] = await Promise.all([
    targeted("community").length ? db.select({ id: communities.id, name: communities.name }).from(communities).where(inArray(communities.id, targeted("community"))) : [],
    targeted("event").length ? db.select({ id: events.id, name: events.title }).from(events).where(inArray(events.id, targeted("event"))) : [],
  ]);
  const watch = watchItems(watchRows, now, Object.fromEntries([...cNames, ...eNames].map((x) => [x.id, x.name])));
  const link = (o: Record<string, string>) => {
    const p = new URLSearchParams({ ...(fam && { famille: fam }), jours, ...(personne && { personne }), ...o });
    for (const [k, v] of [...p.entries()]) if (!v || (k === "jours" && v === "30")) p.delete(k);
    const s = p.toString();
    return `/espace/journal${s ? `?${s}` : ""}`;
  };
  const filtered = Boolean(fam || personne || jours !== "30");

  return (
    <div className="rise space-y-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="kicker">Administration · ajout seul, aucune modification possible</p>
          <h1 className="serif mt-1 text-[34px] leading-tight sm:text-[40px]">Journal d&apos;audit</h1>
          <p className="mt-1 text-[14px] text-ink-2">{total.toLocaleString("fr-FR")} entrées · adresses IP tronquées</p>
        </div>
        <nav aria-label="Filtres rapides" className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-white">{PERIODS[jours]}</span>
          {QUICK.map((k) => (
            <Link
              key={k || "tout"}
              href={link({ famille: k })}
              aria-current={fam === k ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${fam === k ? "border-ink bg-surface text-ink" : "border-line-2 bg-surface text-ink-2 hover:text-ink"}`}
            >
              {k ? FAMILIES[k] : "Tout"}
            </Link>
          ))}
          <details className="relative">
            <summary className="btn-ghost btn-sm cursor-pointer list-none">Filtres ▾</summary>
            <form className="card absolute right-0 z-20 mt-2 w-[min(92vw,340px)] space-y-3 p-4 shadow-lg">
              <div>
                <label className="label" htmlFor="j-famille">Action</label>
                <select id="j-famille" name="famille" defaultValue={fam} className="field">
                  {Object.entries(FAMILIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="j-personne">Personne</label>
                <select id="j-personne" name="personne" defaultValue={personne} className="field">
                  <option value="">Tout le monde</option>
                  {personne && !people.some((p) => p.email === personne) && <option value={personne}>{personne}</option>}
                  {people.map((p) => <option key={p.email} value={p.email}>{p.name} · {p.email}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="j-jours">Période</label>
                <select id="j-jours" name="jours" defaultValue={jours} className="field">
                  {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="flex gap-2">
                <button className="btn-primary btn-sm">Appliquer</button>
                <Link href="/espace/journal" className="btn-ghost btn-sm">Effacer</Link>
              </div>
            </form>
          </details>
        </nav>
      </header>

      <section className="card" aria-labelledby="surveiller">
        <h2 id="surveiller" className="serif border-b border-line px-5 py-3 text-[19px]">À surveiller <span className="font-sans text-[13px] tracking-normal text-ink-3">· 7 jours</span></h2>
        {watch.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-ink-2">Rien à signaler : ni accès refusé, ni rafale d&apos;échecs, ni export cette semaine.</p>
        ) : (
          <ul className="divide-y divide-line">
            {watch.map((w) => (
              <li key={`${w.kind}-${w.title}`} className="flex items-center gap-4 px-5 py-3">
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded-lg text-[13px] font-semibold ${w.tone === "crit" ? "bg-crit-soft text-crit" : w.tone === "warn" ? "bg-warn-soft text-warn" : "bg-plane text-ink-2"}`}
                >
                  {w.count}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold">{w.title}</span>
                  <span className="block text-[13px] text-ink-2">{w.detail}</span>
                </span>
                <Link href={w.href} className="btn-ghost btn-sm shrink-0">
                  Voir<span className="sr-only"> : {w.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Entrées du journal">
        <p className="mb-2 text-[13px] text-ink-2">
          {matching.toLocaleString("fr-FR")} entrée{matching > 1 ? "s" : ""} · {PERIODS[jours]}
          {fam && ` · ${FAMILIES[fam]}`}
          {personne && ` · ${personne}`}
          {matching > LIMIT && ` · les ${LIMIT} plus récentes affichées`}
          {filtered && (
            <>
              {" · "}
              <Link href="/espace/journal" className="underline underline-offset-2">tout afficher</Link>
            </>
          )}
        </p>
        <div className="card hidden overflow-x-auto md:block">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line text-[11.5px] uppercase tracking-[.12em] text-ink-3">
              <tr>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Action</th>
                <th className="px-3 py-3 font-semibold">Détail</th>
                <th className="px-3 py-3 font-semibold">Par</th>
                <th className="px-5 py-3 font-semibold">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="tnum whitespace-nowrap px-5 py-3 text-ink-2">{fmtDateTime(r.at)}</td>
                  <td className="px-3 py-3" title={r.action}><Badge tone={tone(r.action)} wrap>{actionLabel(r.action)}</Badge></td>
                  <td className="px-3 py-3">{r.summary || "—"}</td>
                  <td className="px-3 py-3">
                    {r.actorEmail ? (
                      <>
                        <span className="block">{r.actorName ?? r.actorEmail}</span>
                        <span className="block text-[12px] text-ink-3">{r.actorName ? `${r.actorEmail} · ` : ""}{r.actorRole}</span>
                      </>
                    ) : r.action === "auth.failed" && r.entityId ? (
                      <span className="text-ink-2">{r.entityId}</span>
                    ) : (
                      <span className="text-ink-3">Système</span>
                    )}
                  </td>
                  <td className="tnum whitespace-nowrap px-5 py-3 text-ink-3">{r.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-5 text-[14px] text-ink-2">Aucune entrée pour ces filtres.</p>}
        </div>
        <ul className="card divide-y divide-line md:hidden">
          {rows.map((r) => (
            <li key={r.id} className="px-4 py-3">
              <p className="flex items-center justify-between gap-2 text-[12px] text-ink-3">
                <span className="tnum">{fmtDateTime(r.at)}</span>
                <Badge tone={tone(r.action)}>{actionLabel(r.action)}</Badge>
              </p>
              <p className="mt-1 text-[14px]">
                {auditSentence({ actorName: r.actorName ?? r.actorEmail ?? (r.action === "auth.failed" ? r.entityId : null), action: r.action, summary: r.summary })}
              </p>
              {r.ip && <p className="tnum mt-0.5 text-[12px] text-ink-3">IP {r.ip}</p>}
            </li>
          ))}
          {rows.length === 0 && <li className="p-4 text-[14px] text-ink-2">Aucune entrée pour ces filtres.</li>}
        </ul>
      </section>
    </div>
  );
}
