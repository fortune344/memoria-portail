import fs from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { drizzle as drizzlePg, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";

/**
 * Base de données
 * - Production : PostgreSQL (Neon) via DATABASE_URL.
 * - Développement / démo sans configuration : PGlite (Postgres compilé en WASM),
 *   persistant dans .data/pglite en local, en mémoire sur Vercel.
 * Le même schéma Drizzle et les mêmes migrations SQL servent aux deux.
 */

export type DB = PostgresJsDatabase<typeof schema>;

type Holder = { db: DB; kind: "postgres" | "pglite"; ready?: Promise<void> };
const g = globalThis as unknown as { __memoriaDb?: Holder };

function create(): Holder {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, {
      max: process.env.VERCEL ? 1 : 5,
      prepare: false, // compatible avec le pooler Neon (pgbouncer)
      idle_timeout: 20,
    });
    return { db: drizzlePg(client, { schema }), kind: "postgres" };
  }
  const dataDir = process.env.VERCEL
    ? undefined // mémoire
    : path.join(process.cwd(), ".data", "pglite");
  if (dataDir) fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const client = new PGlite(dataDir);
  return { db: drizzleLite(client, { schema }) as unknown as DB, kind: "pglite" };
}

const holder: Holder = g.__memoriaDb ?? (g.__memoriaDb = create());

export const db = holder.db;
export const dbKind = holder.kind;

/** Applique les migrations puis, si la base est vide, charge les données de démonstration. */
export function ensureDb(): Promise<void> {
  if (!holder.ready) {
    holder.ready = (async () => {
      const migrationsFolder = path.join(process.cwd(), "drizzle");
      if (holder.kind === "postgres") {
        const { migrate } = await import("drizzle-orm/postgres-js/migrator");
        // Une connexion unique et dédiée : le verrou consultatif est pris et rendu sur la même session.
        // L'URL non mutualisée de Neon est préférée (un pooler en mode transaction ne garantit pas la session).
        const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!;
        const conn = postgres(url, { max: 1, prepare: false });
        try {
          await conn`select pg_advisory_lock(424242)`;
          const mdb = drizzlePg(conn, { schema });
          await migrate(mdb, { migrationsFolder });
          await maybeSeed(mdb);
          await conn`select pg_advisory_unlock(424242)`;
        } finally {
          await conn.end();
        }
      } else {
        const { migrate } = await import("drizzle-orm/pglite/migrator");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await migrate(db as any, { migrationsFolder });
        await maybeSeed(db);
      }
    })().catch((err) => {
      holder.ready = undefined;
      throw err;
    });
  }
  return holder.ready;
}

async function maybeSeed(target: DB) {
  if (process.env.SEED_DEMO === "false") return;
  const rows = await target.select({ n: sql<number>`count(*)::int` }).from(schema.user);
  if ((rows[0]?.n ?? 0) > 0) return;
  const { seedDemo } = await import("@/lib/seed");
  await seedDemo(target);
}
