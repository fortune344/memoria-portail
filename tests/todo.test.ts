import { describe, expect, it } from "vitest";
import { conventionTodos, eventTodos, groupTodos, rankTodos, retentionTodos, type TodoItem } from "@/lib/todo";

const now = new Date("2026-12-09T12:00:00Z");
const ev = (o: Partial<Parameters<typeof eventTodos>[0][number]>) => ({
  id: "e1",
  title: "Atelier",
  status: "realise",
  startsAt: new Date("2026-12-01T09:00:00Z"),
  report: null,
  notionError: null,
  ...o,
});

describe("tâches issues des événements", () => {
  it("un événement planifié déjà passé est à clôturer", () => {
    const t = eventTodos([ev({ status: "planifie", startsAt: new Date("2026-12-08T09:00:00Z") })], now);
    expect(t.map((x) => x.kind)).toEqual(["a_cloturer"]);
    expect(t[0].href).toBe("/espace/evenements/e1?onglet=jour-j");
  });
  it("un événement planifié à venir ne demande rien", () => {
    expect(eventTodos([ev({ status: "planifie", startsAt: new Date("2026-12-12T09:00:00Z") })], now)).toEqual([]);
  });
  it("un compte rendu manque après 3 jours, pas avant", () => {
    expect(eventTodos([ev({ startsAt: new Date("2026-12-05T09:00:00Z") })], now).map((x) => x.kind)).toEqual(["cr_manquant"]);
    expect(eventTodos([ev({ startsAt: new Date("2026-12-07T09:00:00Z") })], now)).toEqual([]);
  });
  it("un événement réalisé avec compte rendu ne demande rien", () => {
    expect(eventTodos([ev({ report: "## Déroulé" })], now)).toEqual([]);
  });
  it("un archivage Notion en échec est signalé", () => {
    expect(eventTodos([ev({ report: "ok", notionError: "Jeton Notion invalide" })], now).map((x) => x.kind)).toEqual(["notion_echec"]);
  });
  it("un événement annulé ne demande rien", () => {
    expect(eventTodos([ev({ status: "annule", startsAt: new Date("2026-11-01T09:00:00Z") })], now)).toEqual([]);
  });
});

describe("tâches issues des conventions et des référents", () => {
  it("convention expirée et préavis à donner", () => {
    const t = conventionTodos(
      [
        { id: "c1", reference: "A", communityName: "LJC", state: "expiree", daysLeft: -10, deadline: "2026-10-01", endsOn: "2026-11-29" },
        { id: "c2", reference: "B", communityName: "TST", state: "a_renouveler", daysLeft: 22, deadline: "2026-11-01", endsOn: "2026-12-31" },
        { id: "c3", reference: "C", communityName: "DLL", state: "active", daysLeft: 400, deadline: "2027-11-01", endsOn: "2028-01-01" },
      ],
      now,
    );
    expect(t.map((x) => x.kind)).toEqual(["convention_expiree", "preavis"]);
  });
  it("conservation d'un référent qui expire dans moins de 30 jours", () => {
    const t = retentionTodos(
      [
        { id: "r1", fullName: "A", communityId: "c-ljc", communityName: "LJC", retentionUntil: "2026-12-20" },
        { id: "r2", fullName: "B", communityId: "c-ljc", communityName: "LJC", retentionUntil: "2027-06-01" },
      ],
      now,
    );
    expect(t.map((x) => x.kind)).toEqual(["conservation"]);
    expect(t[0].href).toBe("/espace/communautes/c-ljc#referents");
  });
});

describe("classement", () => {
  it("par urgence puis par ancienneté", () => {
    const item = (kind: TodoItem["kind"], urgency: number, since: string): TodoItem => ({ kind, urgency, since, title: kind, reason: "", href: "", cta: "" });
    const ranked = rankTodos([
      item("cr_manquant", 60, "2026-11-01"),
      item("preavis", 90, "2026-12-01"),
      item("cr_manquant", 60, "2026-10-01"),
    ]);
    expect(ranked.map((x) => `${x.kind}:${x.since}`)).toEqual(["preavis:2026-12-01", "cr_manquant:2026-10-01", "cr_manquant:2026-11-01"]);
  });
});

describe("regroupement des tâches répétitives", () => {
  const cr = (id: string, since: string, title = `Atelier ${id}`): TodoItem => ({
    kind: "cr_manquant", urgency: 60, title, reason: "", since, href: `/espace/evenements/${id}?onglet=apres`, cta: "Rédiger",
  });
  it("au-delà de 2 comptes rendus manquants, une seule ligne qui renvoie à la liste filtrée", () => {
    const g = groupTodos([cr("a", "2026-11-01"), cr("b", "2026-10-17", "Atelier hygiène numérique"), cr("c", "2026-11-20")]);
    expect(g).toHaveLength(1);
    expect(g[0].title).toBe("3 comptes rendus manquants");
    expect(g[0].reason).toContain("Atelier hygiène numérique");
    // La liste filtrée couvre exactement la même période : le nombre annoncé = le nombre affiché.
    expect(g[0].href).toBe("/espace/evenements?a_faire=compte-rendu&du=2026-10-17&au=2026-11-20");
    expect(g[0].since).toBe("2026-10-17");
  });
  it("2 ou moins : lignes séparées", () => {
    expect(groupTodos([cr("a", "2026-11-01"), cr("b", "2026-10-17")])).toHaveLength(2);
  });
});
