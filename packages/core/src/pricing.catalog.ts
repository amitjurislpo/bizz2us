/*
 * The one place for the new Pricing page, onboarding and checkout prices.
 * DRAFT prices: management will approve them later. Change them here only.
 * Every amount is in US cents. The server computes every total from this file;
 * amounts sent by a browser are never trusted.
 */

/**
 * While true the Pricing page shows the "Draft prices · to confirm" badge.
 * Off since 2026-12-08: Amit asked to remove the line everywhere.
 */
export const PRICING_DRAFT = false;

export const PRICING_CATALOG = {
  start: { listCents: 39_900, priceCents: 9_900 },
  one: {
    /** Monthly list price before the plan discount. */
    listCents: 36_200,
    monthlyCents: 19_900,
    /** 12 monthly payments. */
    yearlyCents: 238_800,
    /** Pay once for the year. */
    onceCents: 199_900,
    months: 12,
    discountPercent: 45,
  },
  registeredAgent: { yearlyPerStateCents: 29_900 },
  /** Warehousing & fulfilment: consultation and warehousing plan (fees quoted after the call). */
  warehousing: { consultationCents: 9_900 },
  accounting: { monthlyCents: 19_900, yearlyCents: 199_000, savePercent: 17 },
  mailroom: {
    basic: { monthlyCents: 4_900, yearlyCents: 44_100 },
    premium: { monthlyCents: 5_000, yearlyCents: 45_000 },
    savePercent: 25,
  },
  tax: {
    ccorpCents: 169_900,
    /** Non-US owned single-member LLCs: price not decided yet. */
    smllcCents: null as number | null,
  },
  /** Struck-through values of the four add-ons included in Juris One. */
  oneIncludedListCents: {
    mailroomPremium: 35_000,
    registeredAgent: 29_900,
    accounting: 199_000,
    tax: 169_900,
  },
  /** "Save up to ... a year with Juris One" on the Pricing page. */
  oneSavesUpToCents: 195_000,
} as const;

export type PlanId = "start" | "one";
export type OneBilling = "monthly" | "once";

export interface CheckoutLine {
  readonly label: string;
  /** Negative for discounts. */
  readonly amountCents: number;
}

export interface CheckoutQuote {
  readonly plan: PlanId;
  readonly billing: OneBilling | null;
  readonly items: readonly CheckoutLine[];
  readonly discounts: readonly CheckoutLine[];
  /** What is charged today. */
  readonly totalCents: number;
  /** Name stored on the order line. */
  readonly lineName: string;
  readonly lineBilling: "ONE_TIME" | "MONTHLY" | "YEARLY";
  /** Small print under the summary, or "" for none. */
  readonly note: string;
  /** Registered agent is part of the plan (Juris One). */
  readonly registeredAgentIncluded: boolean;
}

export interface QuoteInput {
  readonly plan: PlanId;
  readonly billing?: OneBilling | null;
  /** e.g. "Delaware" */
  readonly stateLabel: string;
  /** "LLC" or "C-Corp" */
  readonly entityLabel: string;
}

export function formatUsd(cents: number): string {
  const value = cents / 100;
  return (
    "$" +
    value.toLocaleString("en-US", {
      minimumFractionDigits: cents % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

/** Prices that static marketing HTML may show as `{{price:key}}`. */
export const PRICE_TOKENS: Readonly<Record<string, number>> = {
  start: PRICING_CATALOG.start.priceCents,
  startList: PRICING_CATALOG.start.listCents,
  oneMonthly: PRICING_CATALOG.one.monthlyCents,
  oneList: PRICING_CATALOG.one.listCents,
  oneOnce: PRICING_CATALOG.one.onceCents,
  registeredAgent: PRICING_CATALOG.registeredAgent.yearlyPerStateCents,
  warehousingConsultation: PRICING_CATALOG.warehousing.consultationCents,
};

/**
 * Fills `{{price:key}}` tokens in static page HTML from the catalog, so the
 * catalog stays the one place to change a price. An unknown key throws, so a
 * typo can never reach a visitor as a raw placeholder.
 */
export function fillPriceTokens(html: string): string {
  return html.replace(/\{\{price:([A-Za-z]+)\}\}/g, (_, key: string) => {
    const cents = PRICE_TOKENS[key];
    if (cents === undefined) throw new Error(`Unknown price token: ${key}`);
    return formatUsd(cents);
  });
}

/** Indian rupees for display only (we charge in USD). */
export function formatInr(cents: number, rate: number): string {
  const value = Math.round((cents / 100) * rate * 100) / 100;
  return (
    "₹" +
    value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/** Reads INR_DISPLAY_RATE; falls back to the prototype's illustrative 84.50. */
export function inrDisplayRate(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 84.5;
}

export function quoteCheckout(input: QuoteInput): CheckoutQuote {
  const where = `${input.entityLabel} · ${input.stateLabel}`;
  if (input.plan === "start") {
    const p = PRICING_CATALOG.start;
    return {
      plan: "start",
      billing: null,
      items: [{ label: `Start · ${where}`, amountCents: p.listCents }],
      discounts: [
        { label: "Launch offer", amountCents: p.priceCents - p.listCents },
      ],
      totalCents: p.priceCents,
      lineName: `Start · ${where}`,
      lineBilling: "ONE_TIME",
      note: "",
      registeredAgentIncluded: false,
    };
  }
  const o = PRICING_CATALOG.one;
  if (input.billing === "once") {
    return {
      plan: "one",
      billing: "once",
      items: [
        {
          label: `Juris One · ${o.months} months · ${where}`,
          amountCents: o.yearlyCents,
        },
      ],
      discounts: [
        {
          label: "Pay-once saving",
          amountCents: o.onceCents - o.yearlyCents,
        },
      ],
      totalCents: o.onceCents,
      lineName: `Juris One · pay once (${o.months} months) · ${where}`,
      lineBilling: "YEARLY",
      note: "Includes formation, registered agent, mailroom premium, accounting and tax filing for 12 months.",
      registeredAgentIncluded: true,
    };
  }
  return {
    plan: "one",
    billing: "monthly",
    items: [
      { label: `Juris One · monthly · ${where}`, amountCents: o.listCents },
    ],
    discounts: [
      {
        label: `Plan discount (${o.discountPercent}%)`,
        amountCents: o.monthlyCents - o.listCents,
      },
    ],
    totalCents: o.monthlyCents,
    lineName: `Juris One · monthly · ${where}`,
    lineBilling: "MONTHLY",
    note: `Then ${formatUsd(o.monthlyCents)} every month for ${o.months} months (${formatUsd(o.yearlyCents)} a year). Your card is saved securely for monthly payments.`,
    registeredAgentIncluded: true,
  };
}

/** The separate registered agent payment after the Start plan. */
export function quoteRegisteredAgent(stateLabel: string): CheckoutQuote {
  const cents = PRICING_CATALOG.registeredAgent.yearlyPerStateCents;
  return {
    plan: "start",
    billing: null,
    items: [
      {
        label: `Registered agent · ${stateLabel} · 1 year`,
        amountCents: cents,
      },
    ],
    discounts: [],
    totalCents: cents,
    lineName: `Registered agent · ${stateLabel} · 1 year`,
    lineBilling: "YEARLY",
    note: "",
    registeredAgentIncluded: false,
  };
}
