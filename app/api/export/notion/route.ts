import { z } from "zod";
import { apiGuard, json } from "@/lib/api";
import { audit } from "@/lib/authz";
import { createBilanPage, notionStatus, syncAll } from "@/lib/notion";

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("bilan"), title: z.string().min(2).max(200), markdown: z.string().min(10).max(60000) }),
  z.object({ kind: z.literal("evenements") }),
]);

/** Envoi vers Notion (admins) : un bilan devient une page ; « evenements » synchronise toute l'archive. */
export async function POST(req: Request) {
  const u = await apiGuard({ admin: true });
  if (u instanceof Response) return u;
  const status = await notionStatus();
  if (!status.token) return json({ error: "Notion n'est pas branché (NOTION_TOKEN manquant). Utilisez l'export CSV ou Markdown." }, 503);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Requête invalide" }, 400);
  try {
    if (parsed.data.kind === "bilan") {
      const page = await createBilanPage(parsed.data.title, parsed.data.markdown);
      await audit(u, "export.notion", { summary: `Bilan envoyé vers Notion : « ${parsed.data.title} »` });
      return json({ ok: true, url: page.url });
    }
    if (!status.prepared) return json({ error: "Préparez d'abord l'espace Notion (page Intégrations)." }, 409);
    const r = await syncAll();
    await audit(u, "notion.sync", { summary: `Synchronisation Notion : ${r.communities} communautés, ${r.events} événements` });
    return json({ ok: true, ...r });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Erreur Notion" }, 502);
  }
}
