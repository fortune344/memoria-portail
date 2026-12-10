import { describe, expect, it } from "vitest";
import { commitmentPace, commitmentProgress, conventionIcs } from "@/lib/convention-extras";

describe("commitmentPace", () => {
  const p = { target: 4, periodStart: "2026-03-01", periodEnd: "2027-02-28" };
  // Au 2026-12-09, 283 jours sur 365 sont écoulés : 3 événements attendus (4 × 0,78, arrondi bas).
  it("dit « tenu » dès que l'objectif est atteint", () => {
    expect(commitmentPace({ ...p, done: 4 }, "2026-12-09")).toBe("tenu");
    expect(commitmentPace({ ...p, done: 6 }, "2026-04-01")).toBe("tenu");
  });
  it("dit « rythme » quand le nombre réalisé suit le temps écoulé", () => {
    expect(commitmentPace({ ...p, done: 3 }, "2026-12-09")).toBe("rythme");
    expect(commitmentPace({ ...p, done: 0 }, "2026-03-20")).toBe("rythme");
  });
  it("dit « retard » quand il manque des événements au regard du temps écoulé", () => {
    expect(commitmentPace({ ...p, done: 2 }, "2026-12-09")).toBe("retard");
  });
  it("une année terminée sans l'objectif est en retard", () => {
    expect(commitmentPace({ ...p, done: 3 }, "2027-06-01")).toBe("retard");
  });
});

describe("commitmentProgress", () => {
  const c = { startsOn: "2025-03-01", endsOn: "2028-02-29", commitmentEventsPerYear: 4 };

  it("compte l'année courante à partir de la date anniversaire de la prise d'effet", () => {
    const dates = [
      "2026-02-28", // année précédente : non compté
      "2026-03-01", // premier jour de la période
      "2026-07-14T16:00:00.000Z",
      "2026-11-20",
      "2027-02-28", // dernier jour de la période
      "2027-03-01", // année suivante : non compté
    ];
    expect(commitmentProgress(c, dates, "2026-12-09")).toEqual({
      done: 4,
      target: 4,
      periodStart: "2026-03-01",
      periodEnd: "2027-02-28",
    });
  });

  it("avant la date anniversaire, reste sur l'année commencée l'an passé", () => {
    expect(commitmentProgress(c, ["2025-12-01"], "2026-02-10")).toEqual({
      done: 1,
      target: 4,
      periodStart: "2025-03-01",
      periodEnd: "2026-02-28",
    });
  });

  it("une convention expirée montre sa dernière année, pas une année hors convention", () => {
    const r = commitmentProgress({ startsOn: "2024-07-01", endsOn: "2026-06-30", commitmentEventsPerYear: 5 }, [], "2026-12-09");
    expect(r).toMatchObject({ periodStart: "2025-07-01", periodEnd: "2026-06-30" });
  });

  it("une prise d'effet un 29 février tombe le 28 février les années non bissextiles", () => {
    const r = commitmentProgress({ startsOn: "2024-02-29", endsOn: "2030-01-01", commitmentEventsPerYear: 2 }, [], "2025-06-01");
    expect(r).toMatchObject({ periodStart: "2025-02-28", periodEnd: "2026-02-27" });
  });

  it("un engagement nul ou absent donne null", () => {
    expect(commitmentProgress({ ...c, commitmentEventsPerYear: null }, ["2026-05-01"], "2026-12-09")).toBeNull();
    expect(commitmentProgress({ ...c, commitmentEventsPerYear: 0 }, ["2026-05-01"], "2026-12-09")).toBeNull();
  });
});

describe("conventionIcs", () => {
  const conv = { id: "conv-1", reference: "IFT-CONV-2025-003", title: "Partenariat ateliers, données; ouvertes", endsOn: "2027-03-02", noticeDays: 60 };
  const ics = conventionIcs(conv, "Datalab Lomé", new Date("2026-12-09T10:30:00Z"));
  const lines = ics.split("\r\n");

  it("est un calendrier avec deux événements sur la journée", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines.filter((l) => l === "END:VEVENT")).toHaveLength(2);
  });

  it("place le préavis à échéance moins préavis, et la fin à l'échéance", () => {
    expect(lines).toContain("DTSTART;VALUE=DATE:20270101");
    expect(lines).toContain("DTEND;VALUE=DATE:20270102");
    expect(lines).toContain("DTSTART;VALUE=DATE:20270302");
    expect(lines).toContain("SUMMARY:Préavis de la convention IFT-CONV-2025-003");
    expect(lines).toContain("SUMMARY:Fin de la convention IFT-CONV-2025-003");
  });

  it("donne des UID stables et un DTSTAMP", () => {
    expect(lines).toContain("UID:conv-1-preavis@memoria");
    expect(lines).toContain("UID:conv-1-fin@memoria");
    expect(lines.filter((l) => l === "DTSTAMP:20261209T103000Z")).toHaveLength(2);
  });

  it("sépare toutes les lignes par CRLF, plie à 75 octets et échappe le texte", () => {
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("données\\; ouvertes");
    expect(unfolded).toContain("Datalab Lomé");
  });

  it("ne contient ni montant ni signataire", () => {
    expect(ics).not.toMatch(/FCFA|montant|signataire/i);
  });
});
