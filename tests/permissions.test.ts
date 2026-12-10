import { describe, expect, it } from "vitest";
import { canAccessConventions, canManageCommunity, maskIp } from "@/lib/permissions";

const admin = { role: "admin" as const, communityId: null };
const resp = { role: "responsable" as const, communityId: "c-ljc" };

describe("rôles et cloisonnement", () => {
  it("l'admin gère toutes les communautés", () => {
    expect(canManageCommunity(admin, "c-ljc")).toBe(true);
    expect(canManageCommunity(admin, "c-tst")).toBe(true);
  });

  it("un responsable ne gère que sa communauté", () => {
    expect(canManageCommunity(resp, "c-ljc")).toBe(true);
    expect(canManageCommunity(resp, "c-tst")).toBe(false);
  });

  it("un responsable sans communauté ne gère rien", () => {
    expect(canManageCommunity({ role: "responsable", communityId: null }, "c-ljc")).toBe(false);
  });

  it("un compte désactivé perd tous ses droits", () => {
    expect(canManageCommunity({ ...admin, active: false }, "c-ljc")).toBe(false);
    expect(canAccessConventions({ ...admin, active: false })).toBe(false);
  });

  it("le registre des conventions est étanche : admin uniquement", () => {
    expect(canAccessConventions(admin)).toBe(true);
    expect(canAccessConventions(resp)).toBe(false);
    expect(canAccessConventions(null)).toBe(false);
  });

  it("le journal ne garde qu'une IP tronquée", () => {
    expect(maskIp("196.168.12.34")).toBe("196.168.12.0");
    expect(maskIp("2001:db8:85a3:8d3:1319:8a2e:370:7348")).toBe("2001:db8:85a3::");
    expect(maskIp(null)).toBeNull();
  });

  it("tronque aussi les IPv6 abrégées et les IPv4 écrites en IPv6", () => {
    expect(maskIp("::1")).toBe("::");
    expect(maskIp("2a01:e0a::1")).toBe("2a01:e0a::");
    expect(maskIp("::ffff:196.168.12.34")).toBe("196.168.12.0");
    expect(maskIp("inconnu")).toBeNull();
  });
});
