"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { events } from "@/db/schema";
import { requireCommunityAccess, audit } from "@/lib/authz";
import type { FormState } from "@/lib/actions/communities";

const EventSchema = z
  .object({
    communityId: z.string().min(1, "Choisissez une communauté"),
    title: z.string().trim().min(3, "Titre trop court").max(160),
    type: z.enum(["atelier", "meetup", "formation", "hackathon", "conference", "autre"]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "Heure invalide"),
    durationH: z.coerce.number().min(0.5).max(72).default(3),
    venue: z.string().trim().min(2).max(120),
    status: z.enum(["planifie", "realise", "annule"]),
    participantsTotal: z.coerce.number().int().min(0).max(100000).default(0),
    participantsYouth: z.coerce.number().int().min(0).default(0),
    participantsWomen: z.coerce.number().int().min(0).default(0),
    summary: z.string().trim().max(1000).default(""),
    report: z.string().max(20000).optional().default(""),
    isPublic: z.boolean(),
  })
  .refine((d) => d.participantsYouth <= d.participantsTotal, { message: "Le nombre de jeunes dépasse le total des participants." })
  .refine((d) => d.participantsWomen <= d.participantsTotal, { message: "Le nombre de femmes dépasse le total des participants." });

function parse(form: FormData) {
  const fields = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  return { fields, parsed: EventSchema.safeParse({ ...fields, isPublic: fields.isPublic === "on" }) };
}

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const { fields, parsed } = parse(form);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  const u = await requireCommunityAccess(d.communityId);
  const startsAt = new Date(`${d.date}T${d.time}:00Z`);
  const id = crypto.randomUUID();
  await db.insert(events).values({
    id,
    communityId: d.communityId,
    title: d.title,
    type: d.type,
    startsAt,
    endsAt: new Date(startsAt.getTime() + d.durationH * 3600000),
    venue: d.venue,
    status: d.status,
    participantsTotal: d.participantsTotal,
    participantsYouth: d.participantsYouth,
    participantsWomen: d.participantsWomen,
    summary: d.summary,
    report: d.report || null,
    reportByAi: fields.reportByAi === "1",
    isPublic: d.isPublic,
    createdBy: u.id,
  });
  await audit(u, "event.create", { entityType: "event", entityId: id, summary: `Création de l'événement « ${d.title} »` });
  revalidatePath("/espace/evenements");
  redirect(`/espace/evenements/${id}`);
}

export async function updateEvent(id: string, _: FormState, form: FormData): Promise<FormState> {
  const [existing] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  if (!existing) return { error: "Événement introuvable." };
  await requireCommunityAccess(existing.communityId);
  const { fields, parsed } = parse(form);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  // On ne peut pas déplacer un événement vers une communauté hors de son périmètre
  const u = await requireCommunityAccess(d.communityId);
  const startsAt = new Date(`${d.date}T${d.time}:00Z`);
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
      participantsTotal: d.participantsTotal,
      participantsYouth: d.participantsYouth,
      participantsWomen: d.participantsWomen,
      summary: d.summary,
      report: d.report || null,
      reportByAi: fields.reportByAi === "1" ? true : d.report ? existing.reportByAi && d.report === existing.report : false,
      isPublic: d.isPublic,
      updatedAt: new Date(),
    })
    .where(eq(events.id, id));
  await audit(u, "event.update", { entityType: "event", entityId: id, summary: `Mise à jour de « ${d.title} »` });
  revalidatePath(`/espace/evenements/${id}`);
  redirect(`/espace/evenements/${id}`);
}

export async function deleteEvent(form: FormData) {
  const id = String(form.get("id"));
  const [existing] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  if (!existing) return;
  const u = await requireCommunityAccess(existing.communityId);
  await db.delete(events).where(eq(events.id, id));
  await audit(u, "event.delete", { entityType: "event", entityId: id, summary: `Suppression de « ${existing.title} »` });
  revalidatePath("/espace/evenements");
  redirect("/espace/evenements");
}
