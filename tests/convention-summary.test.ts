import { describe, expect, it } from "vitest";
import { conventionSummary, currentConvention } from "@/lib/convention-state";

describe("conventionSummary", () => {
  it("préavis dépassé : avertissement avec la date de fin", () => {
    expect(conventionSummary({ state: "a_renouveler", daysToDeadline: -3, deadline: "2026-12-01", endsOn: "2026-12-31", startsOn: "2025-01-01" })).toEqual({
      tone: "warn",
      text: "préavis dépassé · fin le 31 déc.",
    });
  });
  it("préavis à venir : la date limite du préavis", () => {
    expect(conventionSummary({ state: "a_renouveler", daysToDeadline: 12, deadline: "2026-12-22", endsOn: "2027-01-21", startsOn: "2025-01-21" })).toEqual({
      tone: "warn",
      text: "préavis avant le 22 déc.",
    });
  });
  it("en cours, expirée, résiliée, à venir", () => {
    const base = { daysToDeadline: 100, deadline: "2027-05-01", endsOn: "2027-06-30", startsOn: "2027-01-15" };
    expect(conventionSummary({ ...base, state: "active" })).toEqual({ tone: "good", text: "en cours jusqu'au 30 juin 2027" });
    expect(conventionSummary({ ...base, state: "expiree" })).toEqual({ tone: "crit", text: "expirée le 30 juin 2027" });
    expect(conventionSummary({ ...base, state: "resiliee" })).toEqual({ tone: "neutral", text: "résiliée" });
    expect(conventionSummary({ ...base, state: "a_venir" })).toEqual({ tone: "neutral", text: "commence le 15 janvier 2027" });
  });
});

describe("currentConvention", () => {
  const c = (id: string, state: "active" | "a_renouveler" | "expiree" | "resiliee" | "a_venir", endsOn: string) => ({ id, state, endsOn });
  it("préfère une convention en cours (la plus tardive) à une expirée", () => {
    expect(currentConvention([c("old", "expiree", "2025-12-31"), c("a", "active", "2027-06-30"), c("b", "a_renouveler", "2026-12-31")])?.id).toBe("a");
  });
  it("sinon la dernière expirée, sinon une à venir, sinon rien", () => {
    expect(currentConvention([c("x", "expiree", "2024-12-31"), c("y", "expiree", "2025-12-31")])?.id).toBe("y");
    expect(currentConvention([c("r", "resiliee", "2026-12-31"), c("v", "a_venir", "2027-12-31")])?.id).toBe("v");
    expect(currentConvention([])).toBeNull();
  });
});
