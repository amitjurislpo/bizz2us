import { describe, expect, it } from "vitest";
import {
  MissingPriceError,
  PRICE_SLUGS,
  buildPricingCatalog,
  fillPriceTokens,
  formatInr,
  formatUsd,
  inrDisplayRate,
  quoteCheckout,
  quoteRegisteredAgent,
} from "./pricing.catalog.js";

/** The rows migration 20261209000000_prices_in_database writes (US cents). */
const ROWS = [
  { slug: "start-plan", priceCents: 9_900, listCents: 39_900 },
  { slug: "bizz2us-one", priceCents: 199_900, listCents: null },
  { slug: "bizz2us-one-monthly", priceCents: 19_900, listCents: 36_200 },
  { slug: "registered-agent", priceCents: 28_900, listCents: null },
  { slug: "warehousing-consultation", priceCents: 9_900, listCents: null },
  { slug: "expert-call", priceCents: 9_900, listCents: null },
  { slug: "accounting-monthly", priceCents: 19_900, listCents: null },
  { slug: "accounting-yearly", priceCents: 199_000, listCents: null },
  { slug: "mailroom-basic-monthly", priceCents: 2_900, listCents: null },
  { slug: "mailroom-basic-yearly", priceCents: 26_100, listCents: null },
  { slug: "mailroom-premium-monthly", priceCents: 4_900, listCents: null },
  { slug: "mailroom-premium-yearly", priceCents: 44_100, listCents: null },
  { slug: "tax-ccorp", priceCents: 169_900, listCents: null },
];
const C = buildPricingCatalog(ROWS);

const sum = (q: ReturnType<typeof quoteCheckout>) =>
  [...q.items, ...q.discounts].reduce((t, l) => t + l.amountCents, 0);

describe("pricing catalog (database prices)", () => {
  it("Start: $399 list, launch offer -$300, $99 due today", () => {
    const q = quoteCheckout(C, {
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

  it("Bizz2US One monthly: $362 list, -$163, $199 today, then 12 x $199", () => {
    const q = quoteCheckout(C, {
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
    expect(C.one.monthlyCents * C.one.months).toBe(C.one.yearlyCents);
    expect(q.registeredAgentIncluded).toBe(true);
  });

  it("Bizz2US One pay once: $2,388, saving -$389, $1,999", () => {
    const q = quoteCheckout(C, {
      plan: "one",
      billing: "once",
      stateLabel: "Delaware",
      entityLabel: "C-Corp",
    });
    expect(q.items[0]).toEqual({
      label: "Bizz2US One · 12 months · C-Corp · Delaware",
      amountCents: 238_800,
    });
    expect(q.discounts[0]).toEqual({
      label: "Pay-once saving",
      amountCents: -38_900,
    });
    expect(q.totalCents).toBe(199_900);
    expect(sum(q)).toBe(q.totalCents);
  });

  it("registered agent add-on: $289 per state per year", () => {
    const q = quoteRegisteredAgent(C, "Wyoming");
    expect(q.totalCents).toBe(28_900);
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
        C,
      ),
    ).toBe("<b>$99</b> <s>$399</s> $199 $1,999 $289 $99");
  });
  it("throws on an unknown token instead of showing a placeholder", () => {
    expect(() => fillPriceTokens("{{price:nope}}", C)).toThrow(/nope/);
  });
});

describe("building the catalog from database rows", () => {
  it("derives discounts and savings from the stored prices", () => {
    expect(C.one.discountPercent).toBe(45);
    expect(C.accounting.savePercent).toBe(17);
    expect(C.mailroom.basic.savePercent).toBe(25);
    expect(C.mailroom.premium.savePercent).toBe(25);
    expect(C.tax.smllcCents).toBeNull();
    // Included add-ons ($441 + $289 + $1,990 + $1,699) minus 12 x $199.
    expect(C.oneSavesUpToCents).toBe(203_100);
  });
  it("uses the price as the list price when no list price is stored", () => {
    const c = buildPricingCatalog(
      ROWS.map((r) =>
        r.slug === "start-plan" ? { ...r, listCents: null } : r,
      ),
    );
    expect(c.start.listCents).toBe(c.start.priceCents);
  });
  it("names every missing price instead of guessing one", () => {
    const rows = ROWS.filter(
      (r) => r.slug !== PRICE_SLUGS.start && r.slug !== PRICE_SLUGS.taxCcorp,
    );
    expect(() => buildPricingCatalog(rows)).toThrow(MissingPriceError);
    expect(() => buildPricingCatalog(rows)).toThrow(/start-plan, tax-ccorp/);
  });
  it("follows a price changed in the database", () => {
    const c = buildPricingCatalog(
      ROWS.map((r) =>
        r.slug === "start-plan" ? { ...r, priceCents: 14_900 } : r,
      ),
    );
    expect(
      quoteCheckout(c, {
        plan: "start",
        stateLabel: "Wyoming",
        entityLabel: "LLC",
      }).totalCents,
    ).toBe(14_900);
    expect(fillPriceTokens("{{price:start}}", c)).toBe("$149");
  });
});
