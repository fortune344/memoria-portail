import { z } from "zod";
import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { listEvents } from "@/lib/data";
import { notionConfig, createNotionPage, pushEventsToNotion } from "@/lib/notion";
import { EVENT_TYPES, EVENT_STATUS } from "@/lib/format";

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("bilan"), title: z.string().min(2).max(200), markdown: z.string().min(10).max(60000) }),
  z.object({ kind: z.literal("evenements"), since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }),
]);

export async function POST(req: Request) {
  const u = await apiGuard({ admin: true });
  if (u instanceof Response) return u;
  const cfg = notionConfig();
  if (!cfg.enabled) return json({ error: "Notion n'est pas connecté (NOTION_TOKEN manquant). Utilisez l'export CSV / Markdown." }, 503);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Requête invalide" }, 400);
  try {
    if (parsed.data.kind === "bilan") {
      if (!cfg.pages) return json({ error: "NOTION_PARENT_PAGE_ID manquant" }, 503);
      const page = await createNotionPage(parsed.data.title, parsed.data.markdown);
      await audit(u, "export.notion", { summary: `Bilan envoyé vers Notion : « ${parsed.data.title} »` });
      return json({ ok: true, url: page.url });
    }
    if (!cfg.database) return json({ error: "NOTION_DATABASE_ID manquant" }, 503);
    const evts = await listEvents({ from: parsed.data.since ? new Date(parsed.data.since) : undefined, order: "asc", limit: 300 });
    const n = await pushEventsToNotion(
      evts.map((e) => ({
        title: e.title,
        date: new Date(e.startsAt).toISOString().slice(0, 10),
        community: e.communityName,
        type: EVENT_TYPES[e.type],
        status: EVENT_STATUS[e.status],
        total: e.participantsTotal,
        youth: e.participantsYouth,
        women: e.participantsWomen,
      })),
    );
    await audit(u, "export.notion", { summary: `${n} événements synchronisés vers Notion` });
    return json({ ok: true, count: n });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Erreur Notion" }, 502);
  }
}
