"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { conventions, conventionFiles } from "@/db/schema";
import { requireAdmin, audit } from "@/lib/authz";
import type { FormState } from "@/lib/actions/communities";

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide (AAAA-MM-JJ)");
const Schema = z
  .object({
    reference: z.string().trim().min(3, "Référence requise").max(60),
    communityId: z.string().min(1, "Choisissez la communauté signataire"),
    title: z.string().trim().min(3, "Intitulé requis").max(200),
    object: z.string().trim().max(3000).default(""),
    signedOn: iso.optional().or(z.literal("")),
    startsOn: iso,
    endsOn: iso,
    renewal: z.enum(["aucun", "tacite", "expresse"]),
    noticeDays: z.coerce.number().int().min(0).max(730).default(60),
    amountFcfa: z.coerce.number().int().min(0).optional().or(z.literal("").transform(() => undefined)),
    obligationsIft: z.string().trim().max(3000).default(""),
    obligationsCommunity: z.string().trim().max(3000).default(""),
    commitmentEventsPerYear: z.coerce
      .number("Engagement : un nombre d'événements par an")
      .int("Engagement : un nombre entier d'événements")
      .min(1, "Engagement : au moins 1 événement par an, ou laissez vide")
      .max(366, "Engagement : 366 événements par an au plus")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    signatoryIft: z.string().trim().max(120).optional().default(""),
    signatoryCommunity: z.string().trim().max(120).optional().default(""),
    terminatedOn: iso.optional().or(z.literal("")),
    notes: z.string().trim().max(3000).default(""),
  })
  .refine((d) => d.endsOn > d.startsOn, { message: "La date de fin doit suivre la date de début." });

const MAX = 8 * 1024 * 1024;

async function saveFile(conventionId: string, form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return null;
  if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) throw new Error("Format de fichier non accepté.");
  if (file.size > MAX) throw new Error("Fichier trop lourd (8 Mo maximum).");
  const id = crypto.randomUUID();
  await db.insert(conventionFiles).values({
    id,
    conventionId,
    fileName: file.name.slice(0, 160),
    mimeType: file.type,
    size: file.size,
    dataBase64: Buffer.from(await file.arrayBuffer()).toString("base64"),
  });
  return file.name;
}

function values(d: z.infer<typeof Schema>) {
  return {
    reference: d.reference,
    communityId: d.communityId,
    title: d.title,
    object: d.object,
    signedOn: d.signedOn || null,
    startsOn: d.startsOn,
    endsOn: d.endsOn,
    renewal: d.renewal,
    noticeDays: d.noticeDays,
    amountFcfa: d.amountFcfa ?? null,
    obligationsIft: d.obligationsIft,
    obligationsCommunity: d.obligationsCommunity,
    commitmentEventsPerYear: d.commitmentEventsPerYear ?? null,
    signatoryIft: d.signatoryIft || null,
    signatoryCommunity: d.signatoryCommunity || null,
    terminatedOn: d.terminatedOn || null,
    notes: d.notes,
  };
}

export async function createConvention(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v)]));
  const parsed = Schema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const [dup] = await db.select({ id: conventions.id }).from(conventions).where(eq(conventions.reference, parsed.data.reference));
  if (dup) return { error: "Cette référence existe déjà.", fields };
  const id = crypto.randomUUID();
  await db.insert(conventions).values({ id, ...values(parsed.data), aiExtracted: fields.aiExtracted === "1", createdBy: u.id });
  try {
    const name = await saveFile(id, form);
    if (name) await audit(u, "convention.file_upload", { entityType: "convention", entityId: id, summary: `Dépôt du scan « ${name} »` });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Fichier refusé", fields };
  }
  await audit(u, "convention.create", { entityType: "convention", entityId: id, summary: `Enregistrement de la convention ${parsed.data.reference}${fields.aiExtracted === "1" ? " (lecture IA vérifiée)" : ""}` });
  revalidatePath("/espace/conventions");
  redirect(`/espace/conventions/${id}`);
}

export async function updateConvention(id: string, _: FormState, form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v)]));
  const parsed = Schema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  await db.update(conventions).set({ ...values(parsed.data), updatedAt: new Date() }).where(eq(conventions.id, id));
  try {
    const name = await saveFile(id, form);
    if (name) await audit(u, "convention.file_upload", { entityType: "convention", entityId: id, summary: `Dépôt du scan « ${name} »` });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Fichier refusé", fields };
  }
  await audit(u, "convention.update", { entityType: "convention", entityId: id, summary: `Modification de la convention ${parsed.data.reference}` });
  revalidatePath(`/espace/conventions/${id}`);
  redirect(`/espace/conventions/${id}`);
}

export async function deleteConvention(form: FormData) {
  const u = await requireAdmin();
  const id = String(form.get("id"));
  const [c] = await db.select().from(conventions).where(eq(conventions.id, id)).limit(1);
  if (!c) return;
  await db.delete(conventions).where(eq(conventions.id, id));
  await audit(u, "convention.delete", { entityType: "convention", entityId: id, summary: `Suppression de la convention ${c.reference}` });
  revalidatePath("/espace/conventions");
  redirect("/espace/conventions");
}
