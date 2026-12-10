"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { db, ensureDb } from "@/lib/db";
import { events } from "@/db/schema";
import { requireCommunityAccess, audit } from "@/lib/authz";
import type { FormState } from "@/lib/actions/communities";
import { newCheckinToken } from "@/lib/checkin";
import { isArchivable, syncEvent, trashEventPage } from "@/lib/notion";

const TYPES = ["atelier", "meetup", "formation", "hackathon", "conference", "autre"] as const;

/** Champs de la création courte (le reste se complète sur la fiche). */
const BaseSchema = z.object({
  communityId: z.string().min(1, "Choisissez une communauté"),
  title: z.string().trim().min(3, "Titre trop court").max(160, "Titre trop long (160 caractères au plus)"),
  type: z.enum(TYPES, { message: "Format inconnu" }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide : utilisez le format jj/mm/aaaa"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Heure invalide : utilisez le format hh:mm"),
  durationH: z.coerce.number().min(0.5, "Durée trop courte").max(72, "Durée trop longue").default(3),
  venue: z.string().trim().min(2, "Précisez le lieu").max(120),
});

/** Champs de l'onglet « Avant » (modification complète des informations). */
const InfoSchema = BaseSchema.extend({
  status: z.enum(["planifie", "realise", "annule"]),
  summary: z.string().trim().max(1000).default(""),
  isPublic: z.boolean(),
});

const CountsSchema = z
  .object({
    participantsTotal: z.coerce.number().int("Nombre entier attendu").min(0).max(100000),
    participantsYouth: z.coerce.number().int("Nombre entier attendu").min(0),
    participantsWomen: z.coerce.number().int("Nombre entier attendu").min(0),
  })
  .refine((d) => d.participantsYouth <= d.participantsTotal, { message: "Le nombre de jeunes dépasse le total des participants." })
  .refine((d) => d.participantsWomen <= d.participantsTotal, { message: "Le nombre de femmes dépasse le total des participants." });

const ReportSchema = z.object({ report: z.string().max(20000, "Compte rendu trop long (20 000 caractères au plus)").default("") });

const fieldsOf = (form: FormData) => Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));

/** Date et heure de Lomé (UTC) ; refuse les dates qui débordent (31/02). */
function startOf(date: string, time: string): Date | null {
  const d = new Date(`${date}T${time}:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 16) !== `${date}T${time}` ? null : d;
}

/**
 * Contrôle d'accès d'abord : seule la communauté de l'événement est lue, puis le périmètre est vérifié
 * avant toute autre lecture ou écriture. Un identifiant inconnu reçoit la même réponse qu'un refus.
 */
async function guardEvent(id: string) {
  await ensureDb();
  const [row] = await db.select({ communityId: events.communityId }).from(events).where(eq(events.id, id)).limit(1);
  if (!row) notFound();
  const u = await requireCommunityAccess(row.communityId);
  return { u, communityId: row.communityId };
}

/**
 * Archive Notion après la réponse (l'utilisateur n'attend pas Notion) : un événement réalisé avec compte rendu,
 * ou déjà archivé, est créé ou mis à jour ; un échec est noté sur la fiche (« À réessayer »).
 */
async function archiveLater(id: string) {
  const [e] = await db.select({ status: events.status, report: events.report, notionPageId: events.notionPageId }).from(events).where(eq(events.id, id)).limit(1);
  if (e && isArchivable(e)) after(() => syncEvent(id).catch(() => {}));
}

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const fields = fieldsOf(form);
  const parsed = BaseSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  const u = await requireCommunityAccess(d.communityId);
  const startsAt = startOf(d.date, d.time);
  if (!startsAt) return { error: "Cette date n'existe pas.", fields };
  const id = crypto.randomUUID();
  await db.insert(events).values({
    id,
    communityId: d.communityId,
    title: d.title,
    type: d.type,
    startsAt,
    endsAt: new Date(startsAt.getTime() + d.durationH * 3600000),
    venue: d.venue,
    status: "planifie",
    createdBy: u.id,
  });
  await audit(u, "event.create", { entityType: "event", entityId: id, summary: `Création de l'événement « ${d.title} »` });
  revalidatePath("/espace/evenements");
  redirect(`/espace/evenements/${id}?onglet=avant`);
}

export async function updateEvent(id: string, _: FormState, form: FormData): Promise<FormState> {
  await guardEvent(id);
  const fields = fieldsOf(form);
  const parsed = InfoSchema.safeParse({ ...fields, isPublic: fields.isPublic === "on" });
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  // On ne peut pas déplacer un événement vers une communauté hors de son périmètre.
  const u = await requireCommunityAccess(d.communityId);
  const startsAt = startOf(d.date, d.time);
  if (!startsAt) return { error: "Cette date n'existe pas.", fields };
  await db
    .update(events)
    .set({
      communityId: d.communityId,
      title: d.title,
      type: d.type,
      startsAt,
      endsAt: new Date(startsAt.getTime() + d.durationH * 3600000),
      venue: d.venue,
      status: d.status,
      summary: d.summary,
      isPublic: d.isPublic,
      updatedAt: new Date(),
    })
    .where(eq(events.id, id));
  await audit(u, "event.update", { entityType: "event", entityId: id, summary: `Mise à jour de « ${d.title} »` });
  await archiveLater(id);
  revalidatePath(`/espace/evenements/${id}`);
  redirect(`/espace/evenements/${id}?onglet=avant`);
}

/** Onglet « Jour J » : chiffres déclarés (saisie manuelle) ; l'événement passe à « réalisé ». */
export async function saveCounts(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { u } = await guardEvent(id);
  const fields = fieldsOf(form);
  const parsed = CountsSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const [e] = await db.select({ title: events.title, status: events.status }).from(events).where(eq(events.id, id)).limit(1);
  await db
    .update(events)
    .set({ ...parsed.data, status: e.status === "annule" ? "annule" : "realise", updatedAt: new Date() })
    .where(eq(events.id, id));
  await audit(u, "event.counts", {
    entityType: "event",
    entityId: id,
    summary: `Chiffres déclarés pour « ${e.title} » : ${parsed.data.participantsTotal} participants`,
  });
  await archiveLater(id);
  revalidatePath(`/espace/evenements/${id}`);
  return { ok: "Chiffres enregistrés." };
}

/** Onglet « Après » : compte rendu (écrit, ou dicté puis rédigé par l'IA et relu). */
export async function saveReport(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { u } = await guardEvent(id);
  const fields = fieldsOf(form);
  const parsed = ReportSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const [e] = await db.select({ title: events.title, report: events.report, reportByAi: events.reportByAi }).from(events).where(eq(events.id, id)).limit(1);
  const report = parsed.data.report.trim();
  // « Rédigé avec l'IA » reste vrai tant que le texte rédigé par l'IA n'a pas été remplacé.
  const byAi = fields.reportByAi === "1" ? true : report ? e.reportByAi && report === (e.report ?? "").trim() : false;
  await db
    .update(events)
    .set({ report: report || null, reportByAi: byAi, updatedAt: new Date() })
    .where(eq(events.id, id));
  await audit(u, "event.report", { entityType: "event", entityId: id, summary: `Compte rendu ${report ? "enregistré" : "effacé"} pour « ${e.title} »${byAi ? " (IA, relu)" : ""}` });
  await archiveLater(id);
  revalidatePath(`/espace/evenements/${id}`);
  if (report) redirect(`/espace/evenements/${id}?onglet=apres`);
  return { ok: "Compte rendu effacé." };
}

/* ───────────── Présence par QR (onglet Jour J) ───────────── */

async function checkinAction(form: FormData, kind: "open" | "close" | "regenerate") {
  const id = String(form.get("id"));
  const { u } = await guardEvent(id);
  const [e] = await db.select({ title: events.title, token: events.checkinToken }).from(events).where(eq(events.id, id)).limit(1);
  const now = new Date();
  if (kind === "open") {
    // Le jeton existant est conservé : un QR déjà imprimé reste valable.
    await db.update(events).set({ checkinToken: e.token ?? newCheckinToken(), checkinOpenedAt: now, checkinClosedAt: null }).where(eq(events.id, id));
  } else if (kind === "close") {
    await db.update(events).set({ checkinClosedAt: now }).where(eq(events.id, id));
  } else {
    await db.update(events).set({ checkinToken: newCheckinToken() }).where(eq(events.id, id));
  }
  const what = { open: "Ouverture de la présence", close: "Fermeture de la présence", regenerate: "Nouveau QR (l'ancien n'est plus valable)" }[kind];
  await audit(u, `checkin.${kind}`, { entityType: "event", entityId: id, summary: `${what} : « ${e.title} »` });
  revalidatePath(`/espace/evenements/${id}`);
}

export async function openCheckin(form: FormData) {
  await checkinAction(form, "open");
}
export async function closeCheckin(form: FormData) {
  await checkinAction(form, "close");
}
export async function regenerateCheckinToken(form: FormData) {
  await checkinAction(form, "regenerate");
}

export async function deleteEvent(form: FormData) {
  const id = String(form.get("id"));
  const { u } = await guardEvent(id);
  const [existing] = await db.select({ title: events.title, notionPageId: events.notionPageId }).from(events).where(eq(events.id, id)).limit(1);
  // La page Notion part à la corbeille d'abord ; un échec n'empêche pas la suppression mais reste au journal.
  const notionFailure = await trashEventPage(existing.notionPageId);
  await db.delete(events).where(eq(events.id, id));
  await audit(u, "event.delete", {
    entityType: "event",
    entityId: id,
    summary: `Suppression de « ${existing.title} »${notionFailure ? ` (page Notion à retirer à la main : ${notionFailure})` : ""}`,
  });
  revalidatePath("/espace/evenements");
  redirect("/espace/evenements");
}
