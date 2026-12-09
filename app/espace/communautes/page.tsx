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
          <Link key={c.id} href={`/espace/communautes/${c.id}`} className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(0,0,0,.25)]">
            <div className="h-1.5" style={{ background: c.color }} />
            <div className="flex flex-1 flex-col p-4">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold tracking-tight group-hover:underline">{c.name}</p>
                  <p className="text-[13px] text-ink-2">{c.acronym} · {c.quartier} · depuis {c.foundedYear}</p>
                </div>
                <Badge tone={c.status === "active" ? "good" : c.status === "en_veille" ? "warn" : "neutral"}>{COMMUNITY_STATUS[c.status]}</Badge>
              </div>
              <p className="line-clamp-2 text-[14px] text-ink-2">{c.description}</p>
              <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                <div className="flex gap-5">
                  <div><p className="text-[20px] font-semibold leading-none">{c.eventsCount}</p><p className="mt-1 text-[12px] text-ink-3">événements</p></div>
                  <div><p className="text-[20px] font-semibold leading-none">{fmtNum(c.participants)}</p><p className="mt-1 text-[12px] text-ink-3">participants</p></div>
                </div>
                <p className="text-right text-[12px] text-ink-3">Dernier événement<br />{c.lastEvent ? fmtDate(c.lastEvent) : "—"}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
