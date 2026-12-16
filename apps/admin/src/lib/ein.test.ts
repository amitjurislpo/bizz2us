import { describe, expect, it } from "vitest";
import { formatEin } from "./ein";

describe("formatEin", () => {
  it("accepts nine digits with or without the dash", () => {
    expect(formatEin("12-3456789")).toBe("12-3456789");
    expect(formatEin(" 123456789 ")).toBe("12-3456789");
  });
  it("rejects anything else", () => {
    for (const bad of [
      "",
      "12-345678",
      "1-23456789",
      "12-34567890",
      "AB-CDEFGHI",
    ]) {
      expect(formatEin(bad)).toBeNull();
    }
  });
});
