import { describe, expect, it } from "vitest";
import { isStrongPassword, PASSWORD_RULES } from "./password-rules";

describe("password rules", () => {
  it("accepts a password that meets every rule", () => {
    expect(isStrongPassword("Illustrative-pass-1")).toBe(true);
  });
  it("refuses a password that misses any one rule", () => {
    for (const weak of [
      "Short-1a",
      "illustrative-pass-1",
      "ILLUSTRATIVE-PASS-1",
      "Illustrative-pass-x",
      "Illustrativepass1",
    ]) {
      expect(isStrongPassword(weak)).toBe(false);
      expect(PASSWORD_RULES.filter((r) => !r.test(weak))).toHaveLength(1);
    }
  });
});
