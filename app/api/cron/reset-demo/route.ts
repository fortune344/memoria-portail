import { db, ensureDb } from "@/lib/db";
import { audit } from "@/lib/authz";
import { resetDemo } from "@/lib/seed";
import { demoEnabled } from "@/lib/demo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Remise à zéro nocturne de la démonstration (Vercel Cron, voir vercel.json).
 * Vercel envoie « Authorization: Bearer <CRON_SECRET> » ; sans ce secret, rien ne s'efface (401).
 * Démonstration coupée (SEED_DEMO=false) : refus (403), une vraie instance n'est jamais remise à zéro.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!demoEnabled()) return new Response("Démonstration désactivée : remise à zéro refusée.", { status: 403 });
  await ensureDb();
  await resetDemo(db);
  await audit(null, "demo.reset", { summary: "Démonstration remise à zéro (tâche nocturne)" });
  return Response.json({ ok: true, at: new Date().toISOString() });
}
