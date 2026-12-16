import { describe, expect, it } from "vitest";
import { blockMillisForFailures, waitLabel } from "./lockout.js";

const SEC = 1000;
const MIN = 60 * SEC;

describe("blockMillisForFailures", () => {
  it("escalates with every wrong try", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(blockMillisForFailures)).toEqual([
      0,
      15 * SEC,
      MIN,
      10 * MIN,
      60 * MIN,
      1440 * MIN,
      1440 * MIN,
    ]);
  });
});

describe("waitLabel", () => {
  it("rounds the wait up into words", () => {
    expect(waitLabel(15 * SEC)).toBe("15 seconds");
    expect(waitLabel(500)).toBe("1 second");
    expect(waitLabel(MIN)).toBe("1 minute");
    expect(waitLabel(10 * MIN - 1)).toBe("10 minutes");
    expect(waitLabel(60 * MIN - 1)).toBe("1 hour");
    expect(waitLabel(1440 * MIN - 1)).toBe("1 day");
  });
});
