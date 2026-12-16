import { afterEach, describe, expect, it, vi } from "vitest";
import { generateOtp, isDefaultOtp } from "./otp.js";

afterEach(() => vi.unstubAllEnvs());

describe("generateOtp", () => {
  it("returns 6 digits that change from call to call", () => {
    const codes = Array.from({ length: 2000 }, generateOtp);
    expect(codes.every((code) => /^\d{6}$/.test(code))).toBe(true);
    expect(new Set(codes).size).toBeGreaterThan(1950);
  });
});

describe("isDefaultOtp", () => {
  it("accepts 999963 only", () => {
    vi.stubEnv("DEFAULT_OTP", "");
    expect(isDefaultOtp("999963")).toBe(true);
    expect(isDefaultOtp("999964")).toBe(false);
    expect(isDefaultOtp("99996")).toBe(false);
  });

  it("can be switched off or replaced by env", () => {
    vi.stubEnv("DEFAULT_OTP", "off");
    expect(isDefaultOtp("999963")).toBe(false);
    vi.stubEnv("DEFAULT_OTP", "123123");
    expect(isDefaultOtp("123123")).toBe(true);
    expect(isDefaultOtp("999963")).toBe(false);
  });
});
