import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/authz";
import { listCommunities } from "@/lib/data";
import { PageHeader, Badge } from "@/components/ui";
import { fmtNum, fmtDate, COMMUNITY_STATUS } from "@/lib/format";

export const metadata = { title: "Communautés" };

export default async function CommunautesPage() {
  const u = await requireUser();
  if (u.role !== "admin") redirect(u.communityId ? `/espace/communautes/${u.communityId}` : "/espace");
  const list = await listCommunities();
  return (
    <div className="rise">
      <PageHeader
        kicker="Registre"
        title="Communautés partenaires"
        description={`${list.length} communautés enregistrées · ${list.filter((c) => c.status === "active").length} actives`}
        actions={<Link href="/espace/communautes/nouvelle" className="btn-primary">+ Nouvelle communauté</Link>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <Link
            key={c.id}
            href={`/espace/communautes/${c.id}`}
            className="card group flex flex-col p-4 transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(0,0,0,.25)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: c.color }} />
                <p className="display truncate text-[20px] leading-tight group-hover:underline">{c.name}</p>
              </div>
              <Badge tone={c.status === "active" ? "good" : c.status === "en_veille" ? "warn" : "neutral"}>{COMMUNITY_STATUS[c.status]}</Badge>
            </div>
            <p className="mt-1 text-[13px] text-ink-3">{[c.acronym, c.quartier, c.foundedYear && `depuis ${c.foundedYear}`].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 mb-4 line-clamp-2 text-[14px] text-ink-2">{c.description}</p>
            <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
              <p className="text-[13px] text-ink-2">
                <span className="display text-[22px] text-ink">{c.eventsCount}</span> événement{c.eventsCount > 1 ? "s" : ""}
                <span className="text-ink-3"> · {fmtNum(c.participants)} participants</span>
              </p>
              <p className="text-right text-[12px] text-ink-3">
                {c.lastEvent ? <>dernier le<br />{fmtDate(c.lastEvent)}</> : "aucun événement"}
              </p>
            </div>
            {!c.isPublic && <p className="mt-2 text-[12px] text-ink-3">Non publiée sur le portail</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
