import { eq } from "drizzle-orm";
import { settings } from "@/db/schema";
import type { DB } from "@/lib/db";

/** Réglages de l'instance, stockés en base (table settings). */
export type SettingKey =
  | "notion.communities_ds"
  | "notion.events_ds"
  | "notion.bilans_page"
  | "notion.last_sync"
  | "ai.conventions_allowed";

export async function getSettingFrom(db: DB, key: SettingKey): Promise<string | null> {
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? null;
}

export async function setSettingIn(db: DB, key: SettingKey, value: string | null): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}

async function appDb() {
  const { db, ensureDb } = await import("@/lib/db");
  await ensureDb();
  return db;
}

export async function getSetting(key: SettingKey): Promise<string | null> {
  return getSettingFrom(await appDb(), key);
}

export async function setSetting(key: SettingKey, value: string | null): Promise<void> {
  return setSettingIn(await appDb(), key, value);
}
