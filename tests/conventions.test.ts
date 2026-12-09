import { describe, expect, it } from "vitest";
import { conventionState } from "@/lib/convention-state";

const base = { startsOn: "2026-01-01", endsOn: "2026-12-31", noticeDays: 60, terminatedOn: null };

describe("conventionState — échéances du registre des conventions", () => {
  it("est « en cours » loin de l'échéance", () => {
    const s = conventionState(base, "2026-03-01");
    expect(s.state).toBe("active");
    expect(s.deadline).toBe("2026-11-01"); // fin − 60 jours de préavis
  });

  it("passe « à renouveler » dans la fenêtre préavis + 30 jours", () => {
    expect(conventionState(base, "2026-10-05").state).toBe("a_renouveler");
    expect(conventionState(base, "2026-09-30").state).toBe("active");
  });

  it("compte les jours restants et les jours avant la date limite de préavis", () => {
    const s = conventionState(base, "2026-12-01");
    expect(s.daysLeft).toBe(30);
    expect(s.daysToDeadline).toBe(-30); // préavis déjà dépassé
  });

  it("est « expirée » après la date de fin", () => {
    expect(conventionState(base, "2027-01-01").state).toBe("expiree");
  });

  it("est « à venir » avant la date de début", () => {
    expect(conventionState(base, "2025-12-15").state).toBe("a_venir");
  });

  it("une résiliation prime sur tout le reste", () => {
    expect(conventionState({ ...base, terminatedOn: "2026-06-30" }, "2026-07-01").state).toBe("resiliee");
    expect(conventionState({ ...base, terminatedOn: "2026-06-30" }, "2026-06-01").state).toBe("active");
  });
});
