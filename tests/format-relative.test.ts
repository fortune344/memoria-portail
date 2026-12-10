import { describe, expect, it } from "vitest";
import { fmtRelativeDay } from "@/lib/format";

const now = new Date("2026-12-10T15:00:00Z"); // Lomé = UTC

describe("fmtRelativeDay", () => {
  it("aujourd'hui et hier avec l'heure", () => {
    expect(fmtRelativeDay(new Date("2026-12-10T08:05:00Z"), now)).toBe("aujourd'hui, 08:05");
    expect(fmtRelativeDay(new Date("2026-12-09T22:06:00Z"), now)).toBe("hier, 22:06");
  });
  it("plus ancien : le jour et le mois, l'année seulement si elle diffère", () => {
    expect(fmtRelativeDay(new Date("2026-12-06T10:00:00Z"), now)).toBe("6 déc.");
    expect(fmtRelativeDay(new Date("2026-08-14T10:00:00Z"), now)).toBe("14 août");
    expect(fmtRelativeDay(new Date("2025-11-03T10:00:00Z"), now)).toBe("3 nov. 2025");
  });
  it("minuit pile compte pour le bon jour", () => {
    expect(fmtRelativeDay(new Date("2026-12-10T00:00:00Z"), now)).toBe("aujourd'hui, 00:00");
    expect(fmtRelativeDay(new Date("2026-12-09T23:59:00Z"), now)).toBe("hier, 23:59");
  });
});
