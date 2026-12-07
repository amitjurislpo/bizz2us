import { describe, expect, it } from "vitest";
import {
  PRICING_CATALOG,
  fillPriceTokens,
  formatInr,
  formatUsd,
  inrDisplayRate,
  quoteCheckout,
  quoteRegisteredAgent,
} from "./pricing.catalog.js";

const sum = (q: ReturnType<typeof quoteCheckout>) =>
  [...q.items, ...q.discounts].reduce((t, l) => t + l.amountCents, 0);

describe("pricing catalog (draft prices)", () => {
  it("Start: $399 list, launch offer -$300, $99 due today", () => {
    const q = quoteCheckout({
      plan: "start",
      stateLabel: "Delaware",
      entityLabel: "LLC",
    });
    expect(q.items).toEqual([
      { label: "Start · LLC · Delaware", amountCents: 39_900 },
    ]);
    expect(q.discounts).toEqual([
      { label: "Launch offer", amountCents: -30_000 },
    ]);
    expect(q.totalCents).toBe(9_900);
    expect(sum(q)).toBe(q.totalCents);
    expect(q.registeredAgentIncluded).toBe(false);
    expect(q.lineBilling).toBe("ONE_TIME");
  });

  it("Juris One monthly: $362 list, -$163, $199 today, then 12 x $199", () => {
    const q = quoteCheckout({
      plan: "one",
      billing: "monthly",
      stateLabel: "Wyoming",
      entityLabel: "LLC",
    });
    expect(q.items[0]?.amountCents).toBe(36_200);
    expect(q.discounts[0]).toEqual({
      label: "Plan discount (45%)",
      amountCents: -16_300,
    });
    expect(q.totalCents).toBe(19_900);
    expect(sum(q)).toBe(q.totalCents);
    expect(q.note).toContain("$199 every month for 12 months ($2,388 a year)");
    expect(PRICING_CATALOG.one.monthlyCents * PRICING_CATALOG.one.months).toBe(
      PRICING_CATALOG.one.yearlyCents,
    );
    expect(q.registeredAgentIncluded).toBe(true);
  });

  it("Juris One pay once: $2,388, saving -$389, $1,999", () => {
    const q = quoteCheckout({
      plan: "one",
      billing: "once",
      stateLabel: "Delaware",
      entityLabel: "C-Corp",
    });
    expect(q.items[0]).toEqual({
      label: "Juris One · 12 months · C-Corp · Delaware",
      amountCents: 238_800,
    });
    expect(q.discounts[0]).toEqual({
      label: "Pay-once saving",
      amountCents: -38_900,
    });
    expect(q.totalCents).toBe(199_900);
    expect(sum(q)).toBe(q.totalCents);
  });

  it("registered agent add-on: $299 per state per year", () => {
    const q = quoteRegisteredAgent("Wyoming");
    expect(q.totalCents).toBe(29_900);
    expect(q.lineBilling).toBe("YEARLY");
    expect(q.lineName).toBe("Registered agent · Wyoming · 1 year");
  });

  it("formats USD and INR (display only)", () => {
    expect(formatUsd(9_900)).toBe("$99");
    expect(formatUsd(238_800)).toBe("$2,388");
    expect(formatUsd(1_050)).toBe("$10.50");
    expect(formatInr(9_900, 84.5)).toBe("₹8,365.50");
    expect(formatInr(199_900, 84.5)).toBe("₹1,68,915.50");
  });

  it("reads the INR rate from config with a safe fallback", () => {
    expect(inrDisplayRate("83.25")).toBe(83.25);
    expect(inrDisplayRate(undefined)).toBe(84.5);
    expect(inrDisplayRate("abc")).toBe(84.5);
    expect(inrDisplayRate("-1")).toBe(84.5);
  });
});

describe("price tokens in static marketing HTML", () => {
  it("fills every known token from the catalog", () => {
    expect(
      fillPriceTokens(
        "<b>{{price:start}}</b> <s>{{price:startList}}</s> {{price:oneMonthly}} {{price:oneOnce}} {{price:registeredAgent}} {{price:warehousingConsultation}}",
      ),
    ).toBe("<b>$99</b> <s>$399</s> $199 $1,999 $299 $99");
  });
  it("throws on an unknown token instead of showing a placeholder", () => {
    expect(() => fillPriceTokens("{{price:nope}}")).toThrow(/nope/);
  });
});
