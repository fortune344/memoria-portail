import { afterEach, describe, expect, it, vi } from "vitest";
import { demoLoginCards, isProtectedDemoAccount } from "@/lib/demo";
import { DEMO_ACCOUNTS } from "@/lib/seed";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isProtectedDemoAccount", () => {
  it("protège les comptes de démonstration par défaut", () => {
    vi.stubEnv("SEED_DEMO", "");
    expect(isProtectedDemoAccount("admin@memoria.demo")).toBe(true);
    expect(isProtectedDemoAccount("responsable@memoria.demo")).toBe(true);
    expect(isProtectedDemoAccount("techsoeurs@memoria.demo")).toBe(true);
  });

  it("ignore la casse et les espaces de l'e-mail", () => {
    expect(isProtectedDemoAccount("  Admin@Memoria.Demo ")).toBe(true);
  });

  it("ne protège plus rien quand la démonstration est coupée (SEED_DEMO=false)", () => {
    vi.stubEnv("SEED_DEMO", "false");
    expect(isProtectedDemoAccount("admin@memoria.demo")).toBe(false);
  });

  it("un e-mail inconnu n'est pas protégé", () => {
    expect(isProtectedDemoAccount("afi@exemple.tg")).toBe(false);
    expect(isProtectedDemoAccount("")).toBe(false);
  });
});

describe("bandeau de démonstration", () => {
  it("n'apparaît pas sur une vraie instance (SEED_DEMO=false)", async () => {
    const { DemoBanner } = await import("@/components/ui");
    vi.stubEnv("SEED_DEMO", "false");
    expect(DemoBanner()).toBeNull();
    vi.stubEnv("SEED_DEMO", "");
    expect(DemoBanner()).not.toBeNull();
  });
});

describe("demoLoginCards", () => {
  it("propose les trois comptes de démonstration avec leurs vrais identifiants", () => {
    vi.stubEnv("SEED_DEMO", "");
    const cards = demoLoginCards();
    expect(cards.map((c) => c.email)).toEqual(DEMO_ACCOUNTS.map((a) => a.email));
    for (const c of cards) {
      expect(c.password).toBe(DEMO_ACCOUNTS.find((a) => a.email === c.email)!.password);
      expect(c.label).toBeTruthy();
      expect(c.hint).toBeTruthy();
    }
  });

  it("n'affiche aucun identifiant quand la démonstration est coupée", () => {
    vi.stubEnv("SEED_DEMO", "false");
    expect(demoLoginCards()).toEqual([]);
  });
});
