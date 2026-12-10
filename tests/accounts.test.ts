import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { createTestDb } = await import("./helpers/testdb");
  const db = await createTestDb();
  return { db, dbKind: "pglite", ensureDb: async () => {} };
});

type U = { id: string; name: string; email: string; role: "admin" | "responsable"; communityId: string | null; mustChangePassword: boolean };
const ADMIN: U = { id: "u-admin", name: "Admin", email: "admin@memoria.demo", role: "admin", communityId: null, mustChangePassword: false };
const { state, audits, authApi } = vi.hoisted(() => ({
  state: { current: null as U | null },
  audits: [] as { action: string; entityId?: string; summary?: string }[],
  authApi: {
    signInEmail: async (_: unknown): Promise<unknown> => ({}),
    signOut: async (_: unknown): Promise<unknown> => ({}),
    changePassword: async (_: unknown): Promise<unknown> => ({}),
  },
}));
vi.mock("@/lib/authz", () => ({
  getCurrentUser: vi.fn(async () => state.current),
  requireUser: vi.fn(async () => state.current),
  requireAdmin: vi.fn(async () => state.current),
  audit: vi.fn(async (_u: unknown, action: string, opts: { entityId?: string; summary?: string } = {}) => {
    audits.push({ action, entityId: opts.entityId, summary: opts.summary });
  }),
}));
vi.mock("@/lib/auth", () => ({ auth: { api: authApi } }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { and, eq } from "drizzle-orm";
import { APIError } from "better-auth/api";
import { db } from "@/lib/db";
import { account, session, user } from "@/db/schema";
import { seedDemo } from "@/lib/seed";
import { createUser, resetPassword, toggleUser } from "@/lib/actions/users";
import { changePassword, login, logout } from "@/lib/actions/session";
import { listAccounts } from "@/lib/accounts";
import { auditLog } from "@/db/schema";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const userRow = async (email: string) => (await db.select().from(user).where(eq(user.email, email)).limit(1))[0];
/** redirect() lève une erreur dont le digest contient l'URL. */
const redirectedTo = async (p: Promise<unknown>) => {
  const e = (await p.then(() => null, (x: unknown) => x)) as { digest?: string } | null;
  return e?.digest?.split(";")[2] ?? null;
};

beforeAll(async () => {
  await seedDemo(db);
}, 60_000);
beforeEach(() => {
  audits.length = 0;
  state.current = ADMIN;
  vi.stubEnv("SEED_DEMO", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("première connexion", () => {
  it("un compte créé doit changer son mot de passe à la première connexion", async () => {
    const res = await createUser({}, form({ name: "Yao Mensah", email: "yao@exemple.tg", role: "responsable", communityId: "c-ljc" }));
    expect(res.created?.password).toBeTruthy();
    expect((await userRow("yao@exemple.tg")).mustChangePassword).toBe(true);
  });

  // React 19 vide le formulaire après chaque envoi : la saisie doit revenir avec l'erreur pour être réaffichée.
  it("si l'e-mail existe déjà, la saisie est renvoyée avec l'erreur", async () => {
    const res = await createUser({}, form({ name: "Yao Bis", email: "yao@exemple.tg", role: "responsable", communityId: "c-ljc" }));
    expect(res.error).toBe("Un compte existe déjà avec cet e-mail.");
    expect(res.fields).toEqual({ name: "Yao Bis", email: "yao@exemple.tg", role: "responsable", communityId: "c-ljc" });
  });

  it("un nouveau mot de passe donné par l'admin doit aussi être changé, et ferme les sessions", async () => {
    const yao = await userRow("yao@exemple.tg");
    await db.update(user).set({ mustChangePassword: false }).where(eq(user.id, yao.id));
    await db.insert(session).values({ id: "s-yao", token: "t-yao", userId: yao.id, expiresAt: new Date(Date.now() + 3600e3) });
    const res = await resetPassword({}, form({ id: yao.id }));
    expect(res.created?.password).toBeTruthy();
    expect((await userRow("yao@exemple.tg")).mustChangePassword).toBe(true);
    expect(await db.select().from(session).where(eq(session.userId, yao.id))).toHaveLength(0);
  });

  it("changer son mot de passe lève l'obligation et ramène à l'espace", async () => {
    const yao = await userRow("yao@exemple.tg");
    state.current = { id: yao.id, name: yao.name, email: yao.email, role: "responsable", communityId: "c-ljc", mustChangePassword: true };
    const to = await redirectedTo(changePassword({}, form({ current: "Provisoire-123", next: "Un-mot-de-passe-solide", confirm: "Un-mot-de-passe-solide" })));
    expect(to).toBe("/espace?bienvenue=1");
    expect((await userRow("yao@exemple.tg")).mustChangePassword).toBe(false);
  });
});

describe("démonstration protégée", () => {
  it("on ne peut ni désactiver ni réinitialiser un compte de démonstration", async () => {
    const resp = await userRow("responsable@memoria.demo");
    const hash = (await db.select().from(account).where(and(eq(account.userId, resp.id), eq(account.providerId, "credential"))))[0].password;
    expect(await toggleUser({}, form({ id: resp.id }))).toEqual({ error: "Compte de démonstration protégé." });
    expect(await resetPassword({}, form({ id: resp.id }))).toEqual({ error: "Compte de démonstration protégé." });
    expect((await userRow("responsable@memoria.demo")).active).toBe(true);
    expect((await db.select().from(account).where(eq(account.userId, resp.id)))[0].password).toBe(hash);
  });

  it("un compte de démonstration ne peut pas changer son mot de passe", async () => {
    state.current = { ...ADMIN };
    expect(await changePassword({}, form({ current: "Admin-IFT-2026", next: "Autre-mot-de-passe-1", confirm: "Autre-mot-de-passe-1" }))).toEqual({
      error: "Compte de démonstration protégé.",
    });
  });

  it("sans démonstration (SEED_DEMO=false), ces comptes redeviennent ordinaires", async () => {
    vi.stubEnv("SEED_DEMO", "false");
    const resp = await userRow("responsable@memoria.demo");
    expect(await toggleUser({}, form({ id: resp.id }))).toEqual({ ok: "Compte désactivé." });
    expect((await userRow("responsable@memoria.demo")).active).toBe(false);
    expect(await toggleUser({}, form({ id: resp.id }))).toEqual({ ok: "Compte réactivé." });
    expect((await userRow("responsable@memoria.demo")).active).toBe(true);
  });
});

describe("garde-fous des comptes", () => {
  it("on ne peut pas désactiver son propre compte", async () => {
    vi.stubEnv("SEED_DEMO", "false");
    expect(await toggleUser({}, form({ id: ADMIN.id }))).toEqual({ error: "Vous ne pouvez pas désactiver votre propre compte." });
  });

  it("on ne peut pas désactiver le dernier admin actif", async () => {
    vi.stubEnv("SEED_DEMO", "false");
    state.current = { ...ADMIN, id: "u-autre-admin" };
    expect(await toggleUser({}, form({ id: ADMIN.id }))).toEqual({ error: "Impossible de désactiver le dernier admin actif." });
    expect((await userRow(ADMIN.email)).active).toBe(true);
  });

  it("un compte désactivé se réactive", async () => {
    const yao = await userRow("yao@exemple.tg");
    await db.update(user).set({ active: false }).where(eq(user.id, yao.id));
    expect(await toggleUser({}, form({ id: yao.id }))).toEqual({ ok: "Compte réactivé." });
    expect((await userRow("yao@exemple.tg")).active).toBe(true);
  });
});

describe("connexion et déconnexion", () => {
  it("après connexion, on revient à la page demandée si elle est sûre", async () => {
    authApi.signInEmail = async () => ({ user: { id: "u-admin", email: "admin@memoria.demo", role: "admin", active: true } });
    expect(await redirectedTo(login({}, form({ email: "admin@memoria.demo", password: "x", suite: "/espace/impact?du=2026-01-01" })))).toBe(
      "/espace/impact?du=2026-01-01",
    );
    expect(await redirectedTo(login({}, form({ email: "admin@memoria.demo", password: "x", suite: "https://evil.com" })))).toBe("/espace");
    expect(audits.filter((a) => a.action === "auth.login")).toHaveLength(2);
  });

  it("un échec est journalisé avec l'e-mail en minuscules comme identifiant", async () => {
    authApi.signInEmail = async () => {
      throw new APIError("UNAUTHORIZED", { message: "Invalid email or password" });
    };
    const res = await login({}, form({ email: "  Afi@Exemple.TG ", password: "faux" }));
    expect(res.error).toBe("E-mail ou mot de passe incorrect. La tentative est inscrite au journal.");
    expect(audits).toEqual([expect.objectContaining({ action: "auth.failed", entityId: "afi@exemple.tg" })]);
  });

  // La limite de Better Auth ne vaut que pour ses routes HTTP : un appel direct à auth.api y échappe.
  it("après 5 échecs en 10 minutes, la connexion est refusée sans vérifier le mot de passe", async () => {
    const recent = new Date(Date.now() - 60_000);
    await db.insert(auditLog).values(
      Array.from({ length: 5 }, () => ({ at: recent, action: "auth.failed", entityType: "user", entityId: "cible@exemple.tg" })),
    );
    const signIn = vi.fn(async () => ({ user: { id: "u-c", email: "cible@exemple.tg", role: "responsable", active: true } }));
    authApi.signInEmail = signIn;
    const res = await login({}, form({ email: "Cible@exemple.tg", password: "bon" }));
    expect(res.error).toBe("Trop de tentatives échouées sur ce compte. Réessayez dans quelques minutes.");
    expect(signIn).not.toHaveBeenCalled();
  });

  // Leurs mots de passe sont affichés sur /connexion : les bloquer ne protège rien et saboterait la démo du jury.
  it("un compte de démonstration n'est jamais bloqué par des échecs répétés", async () => {
    const recent = new Date(Date.now() - 60_000);
    await db.insert(auditLog).values(
      Array.from({ length: 6 }, () => ({ at: recent, action: "auth.failed", entityType: "user", entityId: "admin@memoria.demo" })),
    );
    authApi.signInEmail = async () => ({ user: { id: "u-admin", email: "admin@memoria.demo", role: "admin", active: true } });
    expect(await redirectedTo(login({}, form({ email: "admin@memoria.demo", password: "Admin-IFT-2026" })))).toBe("/espace");
  });

  it("les échecs de plus de 10 minutes ne bloquent plus", async () => {
    const old = new Date(Date.now() - 11 * 60_000);
    await db.insert(auditLog).values(
      Array.from({ length: 5 }, () => ({ at: old, action: "auth.failed", entityType: "user", entityId: "ancien@exemple.tg" })),
    );
    authApi.signInEmail = async () => ({ user: { id: "u-a", email: "ancien@exemple.tg", role: "responsable", active: true } });
    expect(await redirectedTo(login({}, form({ email: "ancien@exemple.tg", password: "bon" })))).toBe("/espace");
  });

  it("un compte désactivé reçoit le message prévu", async () => {
    authApi.signInEmail = async () => ({ user: { id: "u-x", email: "x@exemple.tg", role: "responsable", active: false } });
    const res = await login({}, form({ email: "x@exemple.tg", password: "x" }));
    expect(res.error).toBe("Ce compte est désactivé. Contactez l'administrateur de l'Institut.");
  });

  it("la déconnexion ramène à la connexion avec un message", async () => {
    expect(await redirectedTo(logout())).toBe("/connexion?raison=deconnecte");
  });
});

describe("listAccounts", () => {
  it("donne pour chaque compte sa dernière connexion réussie (journal), sa communauté et sa protection", async () => {
    await db.insert(auditLog).values([
      { at: new Date("2026-12-01T10:00:00Z"), action: "auth.login", entityType: "user", entityId: "u-responsable", actorId: "u-responsable" },
      { at: new Date("2026-12-06T18:30:00Z"), action: "auth.login", entityType: "user", entityId: "u-responsable", actorId: "u-responsable" },
      { at: new Date("2026-12-07T09:00:00Z"), action: "auth.failed", entityType: "user", entityId: "responsable@memoria.demo" },
      { at: new Date("2026-12-08T09:00:00Z"), action: "auth.logout", entityType: "user", entityId: "u-responsable" },
    ]);
    const rows = await listAccounts();
    const resp = rows.find((r) => r.email === "responsable@memoria.demo")!;
    expect(resp.lastLogin?.toISOString()).toBe("2026-12-06T18:30:00.000Z");
    expect(resp.communityName).toBeTruthy();
    expect(resp.protectedDemo).toBe(true);
    const yao = rows.find((r) => r.email === "yao@exemple.tg")!;
    expect(yao.lastLogin).toBeNull();
    expect(yao.protectedDemo).toBe(false);
    expect(rows.map((r) => r.role)).toEqual([...rows.map((r) => r.role)].sort());
  });
});
