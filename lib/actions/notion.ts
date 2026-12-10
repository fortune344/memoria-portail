"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { db, ensureDb } from "@/lib/db";
import { events } from "@/db/schema";
import { requireAdmin, requireCommunityAccess, audit } from "@/lib/authz";
import { prepareNotion, syncAll, syncEvent } from "@/lib/notion";
import type { FormState } from "@/lib/actions/communities";

const message = (e: unknown) => (e instanceof Error ? e.message : "Erreur Notion");

/** « Préparer l'espace Notion » : crée ce qui manque (rappeler ne duplique rien). */
export async function prepareNotionAction(_: FormState, _form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  try {
    await prepareNotion();
  } catch (e) {
    return { error: message(e) };
  }
  await audit(u, "notion.prepare", { summary: "Espace Notion préparé : bases Communautés et Événements, page Bilans" });
  revalidatePath("/espace/notion");
  return { ok: "Espace Notion prêt : les bases Communautés et Événements et la page Bilans existent." };
}

/** « Tout synchroniser » : communautés puis événements archivables. */
export async function syncAllAction(_: FormState, _form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  try {
    const r = await syncAll();
    await audit(u, "notion.sync", {
      summary: `Synchronisation Notion : ${r.communities} communautés, ${r.events} événements${r.errors ? `, ${r.errors} échec(s)` : ""}`,
    });
    revalidatePath("/espace", "layout");
    const done = `${r.communities} communauté${r.communities > 1 ? "s" : ""} et ${r.events} événement${r.events > 1 ? "s" : ""} à jour dans Notion`;
    return r.errors ? { error: `${done} ; ${r.errors} échec${r.errors > 1 ? "s" : ""} (détail sur la page Intégrations).` } : { ok: `✓ ${done}.` };
  } catch (e) {
    return { error: message(e) };
  }
}

/** « Réessayer » depuis la fiche : même contrôle d'accès que la fiche ; l'échec éventuel reste affiché sur la fiche. */
export async function retryEventArchive(form: FormData) {
  const id = String(form.get("id"));
  await ensureDb();
  const [row] = await db.select({ communityId: events.communityId }).from(events).where(eq(events.id, id)).limit(1);
  if (!row) notFound();
  await requireCommunityAccess(row.communityId);
  await syncEvent(id).catch(() => {});
  revalidatePath(`/espace/evenements/${id}`);
}
