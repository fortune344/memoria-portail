import { describe, expect, it } from "vitest";
import { actionLabel, auditSentence, failedBursts, watchItems, ACTION_LABELS } from "@/lib/audit-view";

const now = new Date("2026-12-10T12:00:00Z");
const at = (min: number) => new Date(now.getTime() - min * 60_000);
const fail = (email: string | null, minAgo: number) => ({ entityId: email, createdAt: at(minAgo) });

describe("auditSentence", () => {
  it("un acteur nul s'affiche « Système »", () => {
    expect(auditSentence({ actorName: null, action: "demo.reset", summary: "" })).toBe("Système · Démonstration remise à zéro");
  });
  it("nom, action lisible et détail", () => {
    expect(auditSentence({ actorName: "Afi Mensah", action: "event.report", summary: "« Atelier Python (#3) »" })).toBe(
      "Afi Mensah · Compte rendu modifié : « Atelier Python (#3) »",
    );
  });
  it("pas de redite quand le détail commence par l'action", () => {
    expect(auditSentence({ actorName: "Admin", action: "auth.login", summary: "Connexion réussie" })).toBe("Admin · Connexion réussie");
  });
  it("pas de redite quand le détail nomme déjà la personne", () => {
    expect(auditSentence({ actorName: "x@exemple.tg", action: "auth.failed", summary: "Échec de connexion pour x@exemple.tg" })).toBe(
      "Échec de connexion pour x@exemple.tg",
    );
  });
  it("une action inconnue garde son code", () => {
    expect(actionLabel("x.inconnue")).toBe("x.inconnue");
  });
  it("chaque action écrite par le code a un libellé", () => {
    for (const a of ["auth.login", "auth.failed", "access.denied", "referent.renew", "user.disable", "user.enable", "convention.file_download", "convention.agenda", "export.events", "export.notion", "demo.reset", "settings.ai_conventions"]) {
      expect(ACTION_LABELS[a]).toBeTruthy();
    }
  });
});

describe("failedBursts", () => {
  it("5 échecs en 14 minutes donnent 1 rafale avec count: 5", () => {
    const rows = [0, 3, 7, 10, 14].map((m) => fail("cible@exemple.tg", m));
    expect(failedBursts(rows, now)).toEqual([
      { email: "cible@exemple.tg", count: 5, first: at(14), last: at(0), throttled: false },
    ]);
  });
  it("5 échecs étalés sur 20 minutes n'en donnent aucune", () => {
    const rows = [0, 5, 10, 15, 20].map((m) => fail("lent@exemple.tg", m));
    expect(failedBursts(rows, now)).toEqual([]);
  });
  it("5 échecs en moins de 10 minutes : la limite de connexion s'est déclenchée", () => {
    const rows = [0, 2, 4, 6, 9, 30].map((m) => fail("vite@exemple.tg", m));
    expect(failedBursts(rows, now)).toEqual([{ email: "vite@exemple.tg", count: 5, first: at(9), last: at(0), throttled: true }]);
  });
  it("au-delà de 7 jours ou sans e-mail : ignoré", () => {
    const old = [0, 1, 2, 3, 4].map((m) => fail("vieux@exemple.tg", 8 * 24 * 60 + m));
    const anon = [0, 1, 2, 3, 4].map((m) => fail(null, m));
    expect(failedBursts([...old, ...anon], now)).toEqual([]);
  });
});

describe("watchItems", () => {
  type Row = Parameters<typeof watchItems>[0][number];
  const row = (o: Partial<Row>): Row => ({
    action: "auth.login",
    actorEmail: null,
    actorName: null,
    entityType: null,
    entityId: null,
    summary: "",
    at: at(60),
    ...o,
  });

  it("regroupe les accès refusés par personne, avec les pages visées", () => {
    const rows = [
      row({ action: "access.denied", actorEmail: "resp@exemple.tg", entityType: "page", entityId: "/espace/conventions", at: at(10) }),
      row({ action: "access.denied", actorEmail: "resp@exemple.tg", entityType: "page", entityId: "/espace/conventions", at: at(2000) }),
      row({ action: "access.denied", actorEmail: "resp@exemple.tg", entityType: "page", entityId: "/espace/journal", at: at(30) }),
    ];
    const [item] = watchItems(rows, now);
    expect(item).toMatchObject({ kind: "denied", count: 3, tone: "crit", title: "3 accès refusés · resp@exemple.tg" });
    expect(item.detail).toContain("/espace/conventions (×2)");
    expect(item.detail).toContain("/espace/journal");
  });

  it("nomme les communautés et événements visés quand leur nom est connu", () => {
    const rows = [
      row({ action: "access.denied", actorEmail: "resp@exemple.tg", entityType: "community", entityId: "c-dll", at: at(10) }),
      row({ action: "access.denied", actorEmail: "resp@exemple.tg", entityType: "event", entityId: "e-404", at: at(20) }),
    ];
    const [item] = watchItems(rows, now, { "c-dll": "Dev Lomé" });
    expect(item.detail).toContain("communauté « Dev Lomé »");
    expect(item.detail).toContain("événement e-404");
  });

  it("rafales, exports, téléchargements et agendas ; rien au-delà de 7 jours", () => {
    const rows = [
      ...[0, 1, 2, 3, 4].map((m) => row({ action: "auth.failed", entityId: "x@exemple.tg", at: at(m) })),
      row({ action: "export.events", actorEmail: "admin@memoria.demo", actorName: "Admin", at: at(5) }),
      row({ action: "convention.file_download", actorEmail: "admin@memoria.demo", actorName: "Admin", at: at(6) }),
      row({ action: "convention.agenda", actorEmail: "admin@memoria.demo", actorName: "Admin", at: at(7) }),
      row({ action: "export.events", actorEmail: "admin@memoria.demo", at: at(8 * 24 * 60) }),
    ];
    const items = watchItems(rows, now);
    expect(items.map((i) => [i.kind, i.count])).toEqual([
      ["burst", 5],
      ["exports", 1],
      ["downloads", 1],
      ["agendas", 1],
    ]);
  });

  it("rien à signaler : liste vide", () => {
    expect(watchItems([row({ action: "auth.login" })], now)).toEqual([]);
  });
});
