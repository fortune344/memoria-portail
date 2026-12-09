import { describe, expect, it } from "vitest";
import { delta, previousPeriod, retainedCounts, trainingHours } from "@/lib/impact";

const d = (s: string) => new Date(s);

describe("retainedCounts — chiffre retenu entre mesuré (QR) et déclaré", () => {
  it("retient le déclaré quand il dépasse le mesuré, en gardant le nombre mesuré", () => {
    expect(
      retainedCounts({ participantsTotal: 60, participantsYouth: 40, participantsWomen: 20 }, { total: 25, youth: 20, women: 9 }),
    ).toEqual({ total: 60, youth: 40, women: 20, measured: 25, source: "declare" });
  });

  it("retient le mesuré quand il dépasse le déclaré", () => {
    expect(
      retainedCounts({ participantsTotal: 20, participantsYouth: 5, participantsWomen: 5 }, { total: 25, youth: 20, women: 9 }),
    ).toEqual({ total: 25, youth: 20, women: 9, measured: 25, source: "mesure" });
  });

  it("retient le mesuré en cas d'égalité", () => {
    expect(
      retainedCounts({ participantsTotal: 25, participantsYouth: 1, participantsWomen: 1 }, { total: 25, youth: 20, women: 9 }).source,
    ).toBe("mesure");
  });

  it("sans présence, retient le déclaré avec 0 mesuré", () => {
    expect(retainedCounts({ participantsTotal: 30, participantsYouth: 10, participantsWomen: 12 })).toEqual({
      total: 30,
      youth: 10,
      women: 12,
      measured: 0,
      source: "declare",
    });
  });
});

describe("trainingHours — heures de formation dispensées", () => {
  it("vaut 0 sans heure de fin ou si la fin précède le début", () => {
    expect(trainingHours(10, d("2026-01-01T10:00Z"), null)).toBe(0);
    expect(trainingHours(10, d("2026-01-01T10:00Z"), d("2026-01-01T09:00Z"))).toBe(0);
  });
  it("multiplie participants et durée", () => {
    expect(trainingHours(10, d("2026-01-01T10:00Z"), d("2026-01-01T12:30Z"))).toBe(25);
  });
});

describe("comparaison de périodes", () => {
  it("la période précédente a la même durée et se termine juste avant", () => {
    const p = previousPeriod(d("2026-10-01T00:00Z"), d("2026-12-31T23:59:59Z"));
    expect(p.to.getTime()).toBe(d("2026-10-01T00:00Z").getTime() - 1);
    expect(p.to.getTime() - p.from.getTime()).toBe(d("2026-12-31T23:59:59Z").getTime() - d("2026-10-01T00:00Z").getTime());
  });
  it("delta en valeur et en pourcentage", () => {
    expect(delta(120, 100)).toEqual({ diff: 20, pct: 20 });
    expect(delta(5, 0)).toEqual({ diff: 5, pct: null });
    expect(delta(50, 100)).toEqual({ diff: -50, pct: -50 });
  });
});
