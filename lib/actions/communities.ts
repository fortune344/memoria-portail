"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { db, ensureDb } from "@/lib/db";
import { communities, referents } from "@/db/schema";
import { requireAdmin, requireCommunityAccess, audit } from "@/lib/authz";
import { slugify } from "@/lib/format";
import { syncCommunity } from "@/lib/notion";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> };

const PALETTE = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

const CommunitySchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(120),
  acronym: z.string().trim().max(12).optional().default(""),
  description: z.string().trim().max(2000).default(""),
  themes: z.string().trim().max(300).default(""),
  quartier: z.string().trim().max(80).optional().default(""),
  foundedYear: z.coerce.number().int().min(1990).max(2100).optional().or(z.literal("").transform(() => undefined)),
  website: z.string().trim().url("Site web invalide").optional().or(z.literal("")),
  contactEmail: z.string().trim().email("E-mail de contact invalide").optional().or(z.literal("")),
  status: z.enum(["active", "en_veille", "archivee"]).default("active"),
  isPublic: z.coerce.boolean().default(false),
});

function read(form: FormData) {
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
}

export async function createCommunity(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const fields = read(form);
  const parsed = CommunitySchema.safeParse({ ...fields, isPublic: fields.isPublic === "on" });
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  const id = `c-${crypto.randomUUID().slice(0, 8)}`;
  const count = (await db.select({ id: communities.id }).from(communities)).length;
  let slug = slugify(d.name) || id;
  const [exists] = await db.select({ id: communities.id }).from(communities).where(eq(communities.slug, slug));
  if (exists) slug = `${slug}-${id.slice(2, 6)}`;
  await db.insert(communities).values({
    id,
    slug,
    name: d.name,
    acronym: d.acronym || null,
    description: d.description,
    themes: d.themes,
    quartier: d.quartier || null,
    foundedYear: d.foundedYear ?? null,
    website: d.website || null,
    contactEmail: d.contactEmail || null,
    status: d.status,
    isPublic: d.isPublic,
    color: PALETTE[count % PALETTE.length],
  });
  await audit(u, "community.create", { entityType: "community", entityId: id, summary: `Création de la communauté « ${d.name} »` });
  revalidatePath("/espace/communautes");
  redirect(`/espace/communautes/${id}`);
}

export async function updateCommunity(id: string, _: FormState, form: FormData): Promise<FormState> {
  const u = await requireCommunityAccess(id);
  const fields = read(form);
  const parsed = CommunitySchema.safeParse({ ...fields, isPublic: fields.isPublic === "on" });
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  await db
    .update(communities)
    .set({
      name: d.name,
      acronym: d.acronym || null,
      description: d.description,
      themes: d.themes,
      quartier: d.quartier || null,
      foundedYear: d.foundedYear ?? null,
      website: d.website || null,
      contactEmail: d.contactEmail || null,
      // Seul l'Institut change le statut d'une communauté
      ...(u.role === "admin" ? { status: d.status } : {}),
      isPublic: d.isPublic,
      updatedAt: new Date(),
    })
    .where(eq(communities.id, id));
  await audit(u, "community.update", { entityType: "community", entityId: id, summary: `Mise à jour de la fiche « ${d.name} »` });
  // Déjà dans Notion : sa page suit la fiche, après la réponse (les communautés nouvelles partent avec « Tout synchroniser »).
  const [c] = await db.select({ notionPageId: communities.notionPageId }).from(communities).where(eq(communities.id, id)).limit(1);
  if (c?.notionPageId) after(() => syncCommunity(id).catch(() => {}));
  revalidatePath(`/espace/communautes/${id}`);
  redirect(`/espace/communautes/${id}`);
}

const ReferentSchema = z.object({
  fullName: z.string().trim().min(2, "Nom requis").max(120),
  fonction: z.string().trim().min(2, "Fonction requise").max(80),
  email: z.string().trim().email("E-mail invalide").optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ().-]{6,24}$/, "Téléphone invalide")
    .optional()
    .or(z.literal("")),
  consent: z.literal("on", { message: "Le consentement explicite du référent est obligatoire." }),
  consentSource: z.string().trim().min(3, "Précisez comment le consentement a été recueilli").max(200),
});

export async function addReferent(communityId: string, _: FormState, form: FormData): Promise<FormState> {
  const u = await requireCommunityAccess(communityId);
  const fields = read(form);
  const parsed = ReferentSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const d = parsed.data;
  const retention = new Date();
  retention.setUTCFullYear(retention.getUTCFullYear() + 2);
  const id = crypto.randomUUID();
  await db.insert(referents).values({
    id,
    communityId,
    fullName: d.fullName,
    fonction: d.fonction,
    email: d.email || null,
    phone: d.phone || null,
    isPrimary: fields.isPrimary === "on",
    consentGivenAt: new Date(),
    consentSource: d.consentSource,
    retentionUntil: retention.toISOString().slice(0, 10),
  });
  await audit(u, "referent.create", { entityType: "referent", entityId: id, summary: `Ajout d'un référent (${d.fonction}) avec consentement` });
  revalidatePath(`/espace/communautes/${communityId}`);
  return { ok: "Référent ajouté." };
}

/** Droit à l'effacement : suppression définitive des coordonnées. */
export async function deleteReferent(form: FormData) {
  const id = String(form.get("id"));
  // Contrôle d'accès d'abord : seule la communauté est lue ; un identifiant inconnu = même réponse qu'un refus.
  await ensureDb();
  const [scope] = await db.select({ communityId: referents.communityId }).from(referents).where(eq(referents.id, id)).limit(1);
  if (!scope) notFound();
  const u = await requireCommunityAccess(scope.communityId);
  const [r] = await db.select({ fonction: referents.fonction, communityId: referents.communityId }).from(referents).where(eq(referents.id, id)).limit(1);
  await db.delete(referents).where(eq(referents.id, id));
  await audit(u, "referent.delete", { entityType: "referent", entityId: id, summary: `Effacement des données d'un référent (${r.fonction})` });
  revalidatePath(`/espace/communautes/${r.communityId}`);
}

const RenewSchema = z.object({
  consent: z.literal("on", { message: "Le nouveau consentement explicite du référent est obligatoire." }),
  consentSource: z.string().trim().min(3, "Précisez comment le consentement a été recueilli").max(200),
});

/** Prolonger la conservation des coordonnées après un nouveau consentement : date, source et échéance renouvelées. */
export async function renewReferentConsent(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id") ?? "");
  // Contrôle d'accès d'abord : un identifiant inconnu donne la même réponse qu'un refus.
  await ensureDb();
  const [r] = await db
    .select({ communityId: referents.communityId, fonction: referents.fonction })
    .from(referents)
    .where(eq(referents.id, id))
    .limit(1);
  if (!r) notFound();
  const u = await requireCommunityAccess(r.communityId);
  const parsed = RenewSchema.safeParse(read(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const now = new Date();
  const until = new Date(now);
  until.setUTCFullYear(until.getUTCFullYear() + 2);
  const retentionUntil = until.toISOString().slice(0, 10);
  await db
    .update(referents)
    .set({ consentGivenAt: now, consentSource: parsed.data.consentSource, retentionUntil })
    .where(eq(referents.id, id));
  await audit(u, "referent.renew", {
    entityType: "referent",
    entityId: id,
    summary: `Conservation prolongée jusqu'au ${retentionUntil} après nouveau consentement (${r.fonction})`,
  });
  revalidatePath(`/espace/communautes/${r.communityId}`);
  return { ok: `Conservation prolongée jusqu'au ${until.toLocaleDateString("fr-FR", { timeZone: "UTC" })}.` };
}
