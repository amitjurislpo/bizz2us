import { describe, expect, it } from "vitest";
import {
  companyDisplayName,
  draftFromLegacyParams,
  sanitizeDraft,
  validateCompanyName,
} from "./onboarding.js";
import {
  generateStrongPassword,
  isValidEmail,
  passwordMeetsRules,
  passwordScore,
} from "./password.js";

describe("company name rules", () => {
  it("allows empty (decide later) and normal names", () => {
    expect(validateCompanyName("")).toBeNull();
    expect(validateCompanyName("   ")).toBeNull();
    expect(validateCompanyName("Nova Labs")).toBeNull();
  });
  it("needs at least 3 characters when filled", () => {
    expect(validateCompanyName("AB")).toMatch(/at least 3 characters/);
  });
  it("rejects an entity ending typed into the name", () => {
    expect(validateCompanyName("Nova Labs LLC")).toMatch(/Entity ending/);
    expect(validateCompanyName("Nova Labs Inc.")).toMatch(/Entity ending/);
    expect(validateCompanyName("Nova Corporation")).toMatch(/Entity ending/);
    expect(validateCompanyName("Incubator Labs")).toBeNull();
  });
  it("joins name and ending", () => {
    expect(companyDisplayName({ name: "Nova", ending: "LLC" })).toBe(
      "Nova LLC",
    );
    expect(companyDisplayName({ name: "", ending: "LLC" })).toBe("");
  });
});

describe("draft sanitising", () => {
  it("drops unknown values and endings that do not fit the entity", () => {
    const d = sanitizeDraft({
      plan: "hack",
      industry: "Not real",
      formation: "WY-LLC",
      ending: "Inc.",
      name: "Nova",
      price: 1,
    });
    expect(d.plan).toBe("start");
    expect(d.industry).toBe("");
    expect(d.formation).toBe("WY-LLC");
    expect(d.ending).toBe("");
    expect(d).not.toHaveProperty("price");
  });
  it("keeps free text only for Other", () => {
    expect(sanitizeDraft({ industry: "AI", other: "x" }).other).toBe("");
    expect(sanitizeDraft({ industry: "Other", other: " B2B " }).other).toBe(
      "B2B",
    );
  });
});

describe("old /start links", () => {
  it("maps plan and state into the new flow", () => {
    expect(
      draftFromLegacyParams({
        flow: "start",
        plan: "starter",
        state: "Wyoming",
      }),
    ).toEqual({ plan: "start", formation: "WY-LLC" });
    expect(
      draftFromLegacyParams({ plan: "premium", state: "Delaware" }),
    ).toEqual({ plan: "start", formation: "DE-CCORP" });
    expect(
      draftFromLegacyParams({ plan: "premium", state: "Wyoming" }),
    ).toEqual({ plan: "start", formation: "WY-CCORP" });
    expect(draftFromLegacyParams({ plan: "one", billing: "once" })).toEqual({
      plan: "one",
      billing: "once",
    });
    expect(draftFromLegacyParams({ state: "Texas" })).toEqual({});
  });
});

describe("password rules", () => {
  it("needs 10+ chars, upper, lower and a number; symbol optional", () => {
    expect(passwordMeetsRules("Abcdefghi1")).toBe(true);
    expect(passwordMeetsRules("Abcdefgh1")).toBe(false);
    expect(passwordMeetsRules("abcdefghi1")).toBe(false);
    expect(passwordMeetsRules("ABCDEFGHI1")).toBe(false);
    expect(passwordMeetsRules("Abcdefghij")).toBe(false);
    expect(passwordMeetsRules("Abcdefgh1!")).toBe(true);
  });
  it("scores strength", () => {
    expect(passwordScore("")).toBe(0);
    expect(passwordScore("Abcdefghi1")).toBe(4);
    expect(passwordScore("Abcdefghijk1!x")).toBe(6);
  });
  it("suggests passwords that always pass", () => {
    for (let i = 0; i < 50; i++) {
      const p = generateStrongPassword();
      expect(p).toHaveLength(14);
      expect(passwordMeetsRules(p)).toBe(true);
    }
  });
  it("validates email", () => {
    expect(isValidEmail("sam@example.com")).toBe(true);
    expect(isValidEmail("sam@example")).toBe(false);
    expect(isValidEmail("sam example.com")).toBe(false);
  });
});
