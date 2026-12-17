import { describe, expect, it } from "vitest";
import { withDefaultDates } from "./default-dates";

const NOW = new Date("2026-12-16T20:00:00Z");

describe("withDefaultDates", () => {
  it("opens on the last 7 days in the admin's time zone", () => {
    expect(withDefaultDates({}, "Asia/Kolkata", NOW)).toEqual({
      from: "2026-12-11",
      to: "2026-12-17",
    });
  });
  it("keeps dates the admin picked", () => {
    const params = { from: "2026-11-01", to: "" };
    expect(withDefaultDates(params, "UTC", NOW)).toEqual(params);
  });
  it("shows everything once both dates are cleared", () => {
    expect(withDefaultDates({ from: "", to: "" }, "UTC", NOW).dates).toBe(
      "all",
    );
    expect(withDefaultDates({ dates: "all" }, "UTC", NOW)).toEqual({
      dates: "all",
    });
  });
  it("leaves the needs-attention links alone", () => {
    const params = { stale: "7" };
    expect(withDefaultDates(params, "UTC", NOW)).toEqual(params);
  });
});
