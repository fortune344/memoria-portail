import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import * as schema from "@/db/schema";

if (!process.env.BETTER_AUTH_SECRET && process.env.NODE_ENV === "production" && process.env.VERCEL) {
  console.warn("[Mémoria] BETTER_AUTH_SECRET n'est pas défini : secret de démonstration utilisé. À corriger avant toute mise en service réelle.");
}

export const auth = betterAuth({
  appName: "Mémoria — Portail des communautés",
  secret:
    process.env.BETTER_AUTH_SECRET ??
    // Secret de repli pour la démo locale uniquement : définir BETTER_AUTH_SECRET en production.
    "memoria-demo-secret-a-remplacer-en-production-0123456789",
  baseURL: process.env.BETTER_AUTH_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // Pas d'inscription libre : seuls les admins de l'Institut créent les comptes.
    disableSignUp: true,
    minPasswordLength: 10,
  },
  session: {
    expiresIn: 60 * 60 * 8, // 8 h : une journée de travail
    updateAge: 60 * 60,
  },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "responsable", input: false },
      communityId: { type: "string", required: false, input: false },
      active: { type: "boolean", required: false, defaultValue: true, input: false },
      mustChangePassword: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  advanced: {
    database: { generateId: () => crypto.randomUUID() },
  },
  trustedOrigins: process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : [],
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
