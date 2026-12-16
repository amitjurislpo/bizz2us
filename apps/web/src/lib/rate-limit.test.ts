import { describe, expect, it } from "vitest";
import { clientIp, nextCounter } from "./rate-limit-rules";

const now = new Date("2026-01-01T12:00:00Z");

describe("nextCounter", () => {
  it("starts a window, counts inside it and restarts after it", () => {
    const first = nextCounter(null, 60_000, now);
    expect(first).toEqual({
      attempts: 1,
      expires: new Date(now.getTime() + 60_000),
    });
    expect(nextCounter(first, 60_000, now).attempts).toBe(2);
    const later = new Date(now.getTime() + 61_000);
    expect(nextCounter(first, 60_000, later).attempts).toBe(1);
  });
});

describe("clientIp", () => {
  it("ignores addresses the visitor put in front of x-forwarded-for", () => {
    const headers = new Headers({ "x-forwarded-for": "1.1.1.1, 9.9.9.9" });
    expect(clientIp(headers, false)).toBe("9.9.9.9");
  });
  it("prefers the Vercel header on Vercel", () => {
    const headers = new Headers({
      "x-forwarded-for": "1.1.1.1",
      "x-vercel-forwarded-for": "8.8.8.8",
    });
    expect(clientIp(headers, true)).toBe("8.8.8.8");
    expect(clientIp(new Headers(), true)).toBe("unknown");
  });
});
