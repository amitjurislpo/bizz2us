import { describe, expect, it } from "vitest";
import { isBlocked, lockInfo, lockMessage } from "./lockout";

const MIN = 60_000;
const now = new Date("2026-01-01T12:00:00Z");

describe("isBlocked and lockMessage", () => {
  it("is blocked only before lockedUntil", () => {
    const state = { failures: 2, lockedUntil: new Date(now.getTime() + MIN) };
    expect(isBlocked(state, now)).toBe(true);
    expect(isBlocked(state, new Date(now.getTime() + 2 * MIN))).toBe(false);
    expect(isBlocked(null, now)).toBe(false);
  });
  it("shows the wait while blocked", () => {
    const blocked = {
      failures: 1,
      lockedUntil: new Date(now.getTime() + 15_000),
    };
    expect(lockMessage(blocked, now)).toBe(
      "First attempt failed. Try again in 15 seconds.",
    );
  });
  it("counts down from the full block on the wrong try itself", () => {
    const state = {
      failures: 1,
      lockedUntil: new Date(now.getTime() + 13_200),
    };
    const email = "a@example.com";
    expect(lockInfo(email, state, now, true)).toEqual({
      email,
      title: "First attempt failed.",
      seconds: 15,
    });
    expect(lockInfo(email, state, now)?.seconds).toBe(14);
    expect(lockInfo(email, state, new Date(now.getTime() + MIN))).toBeNull();
  });
  it("warns about the next block once a block is over", () => {
    expect(lockMessage({ failures: 2, lockedUntil: null }, now)).toContain(
      "for 10 minutes",
    );
  });
});
