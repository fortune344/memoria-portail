import Link from "next/link";
import { and, count, desc, isNotNull } from "drizzle-orm";
import { requireAdmin } from "@/lib/authz";
import { db, ensureDb } from "@/lib/db";
import { communities, events } from "@/db/schema";
import { notionStatus } from "@/lib/notion";
import { aiProvider, conventionsAiAllowed, PROVIDER_LABEL } from "@/lib/ai";
import { prepareNotionAction, syncAllAction } from "@/lib/actions/notion";
import { setConventionsAi } from "@/lib/actions/settings";
import { NotionActionButton } from "@/components/NotionActions";
import { PageHeader, Card, CardTitle, Badge } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";

export const metadata = { title: "Intégrations" };

export default async function IntegrationsPage() {
  await requireAdmin();
  await ensureDb();
  const [status, failures, [archived], [commsInNotion], aiAllowed] = await Promise.all([
    notionStatus(),
    db
      .select({ id: events.id, title: events.title, error: events.notionError, updatedAt: events.updatedAt })
      .from(events)
      .where(isNotNull(events.notionError))
      .orderBy(desc(events.updatedAt))
      .limit(8),
    db.select({ n: count() }).from(events).where(and(isNotNull(events.notionPageId), isNotNull(events.notionSyncedAt))),
    db.select({ n: count() }).from(communities).where(isNotNull(communities.notionPageId)),
    conventionsAiAllowed(),
  ]);
  const provider = aiProvider();
  const ready = status.token && status.prepared;

  return (
    <div className="rise max-w-4xl">
      <PageHeader
        kicker="Administration · admins uniquement"
        title="Intégrations"
        description="Notion sert d'archive partagée, l'IA de rédactrice. Les deux sont facultatifs : sans eux, Mémoria fonctionne entièrement."
      />

      <div className="space-y-5">
        <Card>
          <CardTitle
            aside={
              ready ? (
                <Badge tone="good">Branché</Badge>
              ) : status.token ? (
                <Badge tone="warn">À préparer</Badge>
              ) : (
                <Badge>Non branché</Badge>
              )
            }
          >
            Archive Notion
          </CardTitle>
          <div className="space-y-4 px-5 pb-5 text-[14.5px] text-ink-2">
            {!status.token || !status.parent ? (
              <>
                <p>Pour brancher Notion (une fois, par un propriétaire de l&apos;espace Notion) :</p>
                <ol className="list-decimal space-y-2 pl-5">
                  <li>
                    Sur le portail développeur de Notion (app.notion.com/developers/connections), choisissez <b>New connection</b>, nommez-la
                    «&nbsp;Mémoria&nbsp;» et prenez la méthode <b>API token</b>.
                  </li>
                  <li>
                    Dans l&apos;onglet <b>Configuration</b>, laissez la connexion lire, modifier et insérer du contenu, puis copiez son{" "}
                    <b>API token</b>.
                  </li>
                  <li>
                    Dans Notion, créez une page «&nbsp;Archive Mémoria&nbsp;». Menu <b>•••</b> en haut à droite, <b>Connections</b>, puis <b>+ Add connection</b>, choisissez
                    «&nbsp;Mémoria&nbsp;». Copiez l&apos;identifiant de la page : les 32 caractères à la fin de son lien.
                  </li>
                  <li>
                    Chez l&apos;hébergeur (Vercel : Settings, puis Environment Variables), renseignez <code>NOTION_TOKEN</code> et{" "}
                    <code>NOTION_PARENT_PAGE_ID</code>, redéployez, puis revenez ici.
                  </li>
                </ol>
                <p className="text-[13px] text-ink-3">
                  État : jeton {status.token ? "présent" : "absent"} · page parente {status.parent ? "renseignée" : "absente"}.
                </p>
              </>
            ) : !status.prepared ? (
              <>
                <p>
                  Le jeton et la page parente sont en place. Préparer l&apos;espace crée sous cette page deux bases reliées,
                  «&nbsp;Communautés&nbsp;» et «&nbsp;Événements&nbsp;», et une page «&nbsp;Bilans d&apos;impact&nbsp;».
                </p>
                <NotionActionButton action={prepareNotionAction} label="Préparer l'espace Notion" pendingLabel="Préparation…" primary />
              </>
            ) : (
              <>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Fact label="Événements archivés" value={String(archived.n)} />
                  <Fact label="Communautés dans Notion" value={String(commsInNotion.n)} />
                  <Fact label="Dernière synchronisation" value={status.lastSync ? fmtDateTime(status.lastSync) : "jamais"} />
                </dl>
                <p>
                  Chaque événement réalisé part dans Notion dès que son compte rendu est enregistré, puis suit ses modifications. Un événement
                  annulé ou supprimé part à la corbeille de Notion. «&nbsp;Tout synchroniser&nbsp;» rattrape le reste, sans créer de doublon.
                </p>
                <NotionActionButton action={syncAllAction} label="Tout synchroniser" pendingLabel="Synchronisation… (une minute environ)" primary />
              </>
            )}

            <details className="rounded-lg border border-line bg-plane px-4 py-3 text-[13.5px]">
              <summary className="cursor-pointer font-semibold text-ink">Ce qui part dans Notion, et ce qui n&apos;y va jamais</summary>
              <p className="mt-2">
                <b>Envoyé :</b> nom, statut, thèmes, quartier et lien public des communautés ; titre, date, format, statut, chiffres retenus
                (avec leur origine : mesurés par QR ou déclarés), visibilité et compte rendu des événements ; les bilans que vous envoyez.
              </p>
              <p className="mt-2">
                <b>Jamais envoyé :</b> les conventions et leurs montants, les référents et leurs coordonnées, l&apos;adresse de contact des
                communautés, le journal.
              </p>
            </details>
          </div>
        </Card>

        {failures.length > 0 && (
          <Card>
            <CardTitle aside={`${failures.length} à réessayer`}>Derniers échecs d&apos;archivage</CardTitle>
            <ul className="divide-y divide-line border-t border-line">
              {failures.map((f) => (
                <li key={f.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <Link href={`/espace/evenements/${f.id}?onglet=apres`} className="font-semibold hover:underline">
                    {f.title}
                  </Link>
                  <span className="text-[13px] text-crit">{f.error}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          <CardTitle aside={<Badge tone={provider === "repli" ? "neutral" : "good"}>{PROVIDER_LABEL[provider]}</Badge>}>Intelligence artificielle</CardTitle>
          <div className="space-y-4 px-5 pb-5 text-[14.5px] text-ink-2">
            {provider === "repli" ? (
              <p>
                Aucune clé d&apos;IA n&apos;est configurée : bilans et exports sont rédigés sans IA, à partir des chiffres. Pour activer
                l&apos;assistant, renseignez <code>GEMINI_API_KEY</code> (offre gratuite de Google) ou <code>ANTHROPIC_API_KEY</code> chez
                l&apos;hébergeur.
              </p>
            ) : (
              <p>L&apos;IA rédige les bilans et les comptes rendus dictés, et répond dans l&apos;assistant. Chaque chiffre qu&apos;elle écrit est revérifié dans la base.</p>
            )}
            <div className="rounded-lg border border-line px-4 py-3">
              <p className="font-semibold text-ink">Conventions et IA : {aiAllowed ? "autorisé" : "désactivé"}</p>
              <p className="mt-1 text-[13.5px]">
                Autorisé, l&apos;IA peut lire une convention scannée pour pré-remplir la saisie et répondre sur les échéances. Désactivé, aucune
                convention n&apos;est jamais envoyée à un service d&apos;IA.
              </p>
              {provider === "gemini" && (
                <p className="mt-2 text-[13px] text-warn">
                  ▲ Avec l&apos;offre gratuite de Gemini, Google peut réutiliser les contenus envoyés et les faire relire par des personnes.
                  Ne l&apos;autorisez que pour des conventions sans information confidentielle.
                </p>
              )}
              <form action={setConventionsAi} className="mt-3">
                <input type="hidden" name="allowed" value={aiAllowed ? "false" : "true"} />
                <button className="btn-ghost btn-sm">{aiAllowed ? "Désactiver pour les conventions" : "Autoriser pour les conventions"}</button>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line px-4 py-3">
      <dt className="text-[12.5px] text-ink-3">{label}</dt>
      <dd className="display mt-0.5 text-[22px] leading-tight text-ink">{value}</dd>
    </div>
  );
}
