import { describe, expect, it } from "vitest";
import { formatFrDate, formatFrTime, parseFrDateTime } from "@/lib/dates";

describe("dates saisies à la française (heure de Lomé = UTC)", () => {
  it("lit jj/mm/aaaa et hh:mm", () => {
    expect(parseFrDateTime("09/12/2026", "18:30")?.toISOString()).toBe("2026-12-09T18:30:00.000Z");
  });
  it("accepte un jour ou un mois sur un chiffre", () => {
    expect(parseFrDateTime("9/12/2026")?.toISOString().slice(0, 10)).toBe("2026-12-09");
    expect(parseFrDateTime("1/2/2026")?.toISOString().slice(0, 10)).toBe("2026-02-01");
  });
  it("refuse les dates impossibles et les saisies invalides", () => {
    expect(parseFrDateTime("31/02/2026")).toBeNull();
    expect(parseFrDateTime("abc")).toBeNull();
    expect(parseFrDateTime("")).toBeNull();
    expect(parseFrDateTime("09/12/2026", "25:00")).toBeNull();
    expect(parseFrDateTime("09/12/2026", "18:75")).toBeNull();
  });
  it("sans heure, retient minuit", () => {
    expect(parseFrDateTime("09/12/2026")?.toISOString()).toBe("2026-12-09T00:00:00.000Z");
  });
  it("formate en jj/mm/aaaa et hh:mm", () => {
    expect(formatFrDate(new Date("2026-01-05T00:00:00Z"))).toBe("05/01/2026");
    expect(formatFrTime(new Date("2026-01-05T09:05:00Z"))).toBe("09:05");
  });
});
