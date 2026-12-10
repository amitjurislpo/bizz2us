/*
 * Prices for the Pricing page, onboarding, checkout and the marketing pages.
 * The amounts live in the database (CatalogItem rows, edited in admin Settings): the web app
 * loads the rows listed in PRICE_SLUGS and turns them into a PricingCatalog with
 * buildPricingCatalog. Nothing here holds a price. Every amount is in US cents. The server
 * computes every total from the catalog; amounts sent by a browser are never trusted.
 */

/**
 * While true the Pricing page shows the "Draft prices · to confirm" badge.
 * Off since 2026-12-08: Amit asked to remove the line everywhere.
 */
export const PRICING_DRAFT = false;

/** Bizz2US One is a 12-month plan (a term, not a price). */
export const BIZZ2US_ONE_MONTHS = 12;

/** CatalogItem slugs the pricing catalog is built from. */
export const PRICE_SLUGS = {
  start: "start-plan",
  oneOnce: "bizz2us-one",
  oneMonthly: "bizz2us-one-monthly",
  registeredAgent: "registered-agent",
  warehousingConsultation: "warehousing-consultation",
  expertCall: "expert-call",
  accountingMonthly: "accounting-monthly",
  accountingYearly: "accounting-yearly",
  mailroomBasicMonthly: "mailroom-basic-monthly",
  mailroomBasicYearly: "mailroom-basic-yearly",
  mailroomPremiumMonthly: "mailroom-premium-monthly",
  mailroomPremiumYearly: "mailroom-premium-yearly",
  taxCcorp: "tax-ccorp",
  /** Optional: non-US owned single-member LLC tax filing (price not decided yet). */
  taxSmllc: "tax-smllc",
} as const;

export type PriceKey = keyof typeof PRICE_SLUGS;

/** One active CatalogItem row, in cents. */
export interface PriceRow {
  readonly slug: string;
  readonly priceCents: number;
  /** Struck-through "was" price, or null. */
  readonly listCents: number | null;
}

export interface PricingCatalog {
  readonly start: { readonly listCents: number; readonly priceCents: number };
  readonly one: {
    /** Monthly list price before the plan discount. */
    readonly listCents: number;
    readonly monthlyCents: number;
    /** 12 monthly payments. */
    readonly yearlyCents: number;
    /** Pay once for the year. */
    readonly onceCents: number;
    readonly months: number;
    readonly discountPercent: number;
  };
  readonly registeredAgent: { readonly yearlyPerStateCents: number };
  readonly warehousing: { readonly consultationCents: number };
  readonly expertCall: { readonly cents: number };
  readonly accounting: {
    readonly monthlyCents: number;
    readonly yearlyCents: number;
    readonly savePercent: number;
  };
  readonly mailroom: {
    readonly basic: {
      readonly monthlyCents: number;
      readonly yearlyCents: number;
      readonly savePercent: number;
    };
    readonly premium: {
      readonly monthlyCents: number;
      readonly yearlyCents: number;
      readonly savePercent: number;
    };
  };
  readonly tax: {
    readonly ccorpCents: number;
    /** Null while the price is not decided (no active row). */
    readonly smllcCents: number | null;
  };
  /** Struck-through values of the four add-ons included in Bizz2US One (their yearly prices). */
  readonly oneIncludedListCents: {
    readonly mailroomPremium: number;
    readonly registeredAgent: number;
    readonly accounting: number;
    readonly tax: number;
  };
  /** "Save up to ... a year with Bizz2US One": included add-ons minus 12 monthly payments. */
  readonly oneSavesUpToCents: number;
}

/** Thrown when an active price the website needs is missing from the database. */
export class MissingPriceError extends Error {
  constructor(readonly slugs: readonly string[]) {
    super(
      `Missing or inactive prices in the catalog: ${slugs.join(", ")}. Add them in admin Settings.`,
    );
    this.name = "MissingPriceError";
  }
}

const percentOff = (paid: number, full: number) =>
  full > 0 ? Math.round((1 - paid / full) * 100) : 0;

/** Builds the pricing catalog from active CatalogItem rows. Throws if a required price is missing. */
export function buildPricingCatalog(rows: readonly PriceRow[]): PricingCatalog {
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const missing: string[] = [];
  const row = (key: PriceKey): PriceRow => {
    const r = bySlug.get(PRICE_SLUGS[key]);
    if (!r) {
      missing.push(PRICE_SLUGS[key]);
      return { slug: PRICE_SLUGS[key], priceCents: 0, listCents: null };
    }
    return r;
  };
  const start = row("start");
  const oneOnce = row("oneOnce");
  const oneMonthly = row("oneMonthly");
  const ra = row("registeredAgent");
  const warehousing = row("warehousingConsultation");
  const expert = row("expertCall");
  const accM = row("accountingMonthly");
  const accY = row("accountingYearly");
  const mbM = row("mailroomBasicMonthly");
  const mbY = row("mailroomBasicYearly");
  const mpM = row("mailroomPremiumMonthly");
  const mpY = row("mailroomPremiumYearly");
  const taxC = row("taxCcorp");
  if (missing.length) throw new MissingPriceError(missing);
  const smllc = bySlug.get(PRICE_SLUGS.taxSmllc)?.priceCents ?? null;

  const monthly = oneMonthly.priceCents;
  const oneList = oneMonthly.listCents ?? monthly;
  const yearly = monthly * BIZZ2US_ONE_MONTHS;
  const included = {
    mailroomPremium: mpY.priceCents,
    registeredAgent: ra.priceCents,
    accounting: accY.priceCents,
    tax: taxC.priceCents,
  };
  const includedTotal =
    included.mailroomPremium +
    included.registeredAgent +
    included.accounting +
    included.tax;
  return {
    start: {
      listCents: start.listCents ?? start.priceCents,
      priceCents: start.priceCents,
    },
    one: {
      listCents: oneList,
      monthlyCents: monthly,
      yearlyCents: yearly,
      onceCents: oneOnce.priceCents,
      months: BIZZ2US_ONE_MONTHS,
      discountPercent: percentOff(monthly, oneList),
    },
    registeredAgent: { yearlyPerStateCents: ra.priceCents },
    warehousing: { consultationCents: warehousing.priceCents },
    expertCall: { cents: expert.priceCents },
    accounting: {
      monthlyCents: accM.priceCents,
      yearlyCents: accY.priceCents,
      savePercent: percentOff(accY.priceCents, accM.priceCents * 12),
    },
    mailroom: {
      basic: {
        monthlyCents: mbM.priceCents,
        yearlyCents: mbY.priceCents,
        savePercent: percentOff(mbY.priceCents, mbM.priceCents * 12),
      },
      premium: {
        monthlyCents: mpM.priceCents,
        yearlyCents: mpY.priceCents,
        savePercent: percentOff(mpY.priceCents, mpM.priceCents * 12),
      },
    },
    tax: { ccorpCents: taxC.priceCents, smllcCents: smllc },
    oneIncludedListCents: included,
    oneSavesUpToCents: Math.max(0, includedTotal - yearly),
  };
}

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
  /** Registered agent is part of the plan (Bizz2US One). */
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
export function priceTokens(
  c: PricingCatalog,
): Readonly<Record<string, number>> {
  return {
    start: c.start.priceCents,
    startList: c.start.listCents,
    oneMonthly: c.one.monthlyCents,
    oneList: c.one.listCents,
    oneOnce: c.one.onceCents,
    registeredAgent: c.registeredAgent.yearlyPerStateCents,
    warehousingConsultation: c.warehousing.consultationCents,
  };
}

/**
 * Fills `{{price:key}}` tokens in static page HTML from the catalog, so the
 * database stays the one place to change a price. An unknown key throws, so a
 * typo can never reach a visitor as a raw placeholder.
 */
export function fillPriceTokens(html: string, c: PricingCatalog): string {
  const tokens = priceTokens(c);
  return html.replace(/\{\{price:([A-Za-z]+)\}\}/g, (_, key: string) => {
    const cents = tokens[key];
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

export function quoteCheckout(
  c: PricingCatalog,
  input: QuoteInput,
): CheckoutQuote {
  const where = `${input.entityLabel} · ${input.stateLabel}`;
  if (input.plan === "start") {
    const p = c.start;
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
  const o = c.one;
  if (input.billing === "once") {
    return {
      plan: "one",
      billing: "once",
      items: [
        {
          label: `Bizz2US One · ${o.months} months · ${where}`,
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
      lineName: `Bizz2US One · pay once (${o.months} months) · ${where}`,
      lineBilling: "YEARLY",
      note: "Includes formation, registered agent, mailroom premium, accounting and tax filing for 12 months.",
      registeredAgentIncluded: true,
    };
  }
  return {
    plan: "one",
    billing: "monthly",
    items: [
      { label: `Bizz2US One · monthly · ${where}`, amountCents: o.listCents },
    ],
    discounts: [
      {
        label: `Plan discount (${o.discountPercent}%)`,
        amountCents: o.monthlyCents - o.listCents,
      },
    ],
    totalCents: o.monthlyCents,
    lineName: `Bizz2US One · monthly · ${where}`,
    lineBilling: "MONTHLY",
    note: `Then ${formatUsd(o.monthlyCents)} every month for ${o.months} months (${formatUsd(o.yearlyCents)} a year). Your card is saved securely for monthly payments.`,
    registeredAgentIncluded: true,
  };
}

/** The separate registered agent payment after the Start plan. */
export function quoteRegisteredAgent(
  c: PricingCatalog,
  stateLabel: string,
): CheckoutQuote {
  const cents = c.registeredAgent.yearlyPerStateCents;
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
