import { describe, expect, it } from "vitest";
import { aggregateCheckins, checkinState, newCheckinToken } from "@/lib/checkin";

const at = (s: string) => new Date(s);
const ev = (o: Partial<{ startsAt: Date; endsAt: Date | null; checkinOpenedAt: Date | null; checkinClosedAt: Date | null }> = {}) => ({
  startsAt: at("2026-12-19T18:00:00Z"),
  endsAt: at("2026-12-19T20:00:00Z"),
  checkinOpenedAt: null,
  checkinClosedAt: null,
  ...o,
});

describe("checkinState — fenêtre automatique", () => {
  it("de 2 h avant le début à 4 h après la fin", () => {
    expect(checkinState(ev(), at("2026-12-19T15:59:00Z"))).toBe("pas_encore");
    expect(checkinState(ev(), at("2026-12-19T16:00:00Z"))).toBe("ouverte");
    expect(checkinState(ev(), at("2026-12-20T00:00:00Z"))).toBe("ouverte");
    expect(checkinState(ev(), at("2026-12-20T00:01:00Z"))).toBe("fermee");
  });

  it("sans heure de fin : jusqu'à 4 h après le début", () => {
    const e = ev({ endsAt: null });
    expect(checkinState(e, at("2026-12-19T21:59:00Z"))).toBe("ouverte");
    expect(checkinState(e, at("2026-12-19T22:01:00Z"))).toBe("fermee");
  });
});

describe("checkinState — ouverture et fermeture manuelles", () => {
  it("ouverte manuellement 3 jours avant : 12 h, puis retour à la règle automatique", () => {
    const e = ev({ checkinOpenedAt: at("2026-12-16T18:00:00Z") });
    expect(checkinState(e, at("2026-12-16T18:00:00Z"))).toBe("ouverte");
    expect(checkinState(e, at("2026-12-17T05:59:00Z"))).toBe("ouverte");
    expect(checkinState(e, at("2026-12-17T06:01:00Z"))).toBe("pas_encore");
  });

  it("fermée manuellement : fermée même pendant la fenêtre", () => {
    const e = ev({ checkinClosedAt: at("2026-12-19T17:00:00Z") });
    expect(checkinState(e, at("2026-12-19T18:30:00Z"))).toBe("fermee");
  });
});

describe("aggregateCheckins", () => {
  it("jeunes = 15–24 + 25–35, femmes = « femme »", () => {
    const rows = [
      { ageBand: "15_24", gender: "femme" },
      { ageBand: "25_35", gender: "homme" },
      { ageBand: "plus_35", gender: "nsp" },
      { ageBand: "moins_15", gender: "homme" },
    ];
    expect(aggregateCheckins(rows)).toEqual({ total: 4, youth: 2, women: 1 });
  });
});

describe("qrSvg", () => {
  it("génère un SVG autonome (sans fond imposé), sans script", async () => {
    const { qrSvg } = await import("@/lib/qr");
    const svg = await qrSvg("https://memoria.example/p/abcdefghijklmnopqrstuv");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("<path");
    expect(svg).not.toContain("<script");
  });
});

describe("newCheckinToken", () => {
  it("16 octets aléatoires en base64url (22 caractères), jamais deux fois le même", () => {
    const a = newCheckinToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(newCheckinToken()).not.toBe(a);
  });
});
