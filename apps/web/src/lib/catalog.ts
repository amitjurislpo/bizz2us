import { PRICE_SLUGS } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";

/**
 * Services an existing company can order on /start?flow=manage: website id -> catalog slug.
 * Names and prices come from the database rows.
 */
export const MANAGE_ADDON_SLUGS = {
  ein: "ein",
  bank: "virtual-bank",
  mailroomBasic: PRICE_SLUGS.mailroomBasicMonthly,
  mailroomPremium: PRICE_SLUGS.mailroomPremiumMonthly,
  accounting: PRICE_SLUGS.accountingMonthly,
  tax: PRICE_SLUGS.taxCcorp,
  office: "office-address",
} as const;
export const MANAGE_ADDON_IDS = Object.keys(MANAGE_ADDON_SLUGS) as [
  AddonId,
  ...AddonId[],
];
/** The Global plan (warehousing) starts with this paid consultation. */
export const GLOBAL_CONSULT_SLUG = PRICE_SLUGS.warehousingConsultation;

export type AddonId = keyof typeof MANAGE_ADDON_SLUGS;

export const STATE_LABELS: Record<string, string> = {
  WYOMING: "Wyoming",
  TEXAS: "Texas",
  DELAWARE: "Delaware",
  FLORIDA: "Florida",
  NEVADA: "Nevada",
  NEW_YORK: "New York",
  CALIFORNIA: "California",
  NEW_MEXICO: "New Mexico",
  WASHINGTON: "Washington",
};

export function stateCodeFromLabel(label: string): string | null {
  const hit = Object.entries(STATE_LABELS).find(([, name]) => name === label);
  return hit ? hit[0] : null;
}

export interface CatalogItemRow {
  id: string;
  slug: string;
  name: string;
  price: number;
  billing: "ONE_TIME" | "MONTHLY" | "YEARLY";
}

/** Active catalog items and state fees, exactly as admins have set them. */
export async function loadCatalog() {
  const [items, fees] = await Promise.all([
    // Only the columns used here, so this also works on a database without the newer columns.
    prisma.catalogItem.findMany({
      where: { active: true },
      select: {
        id: true,
        slug: true,
        name: true,
        priceUsd: true,
        billing: true,
      },
    }),
    prisma.stateFee.findMany({ where: { active: true } }),
  ]);
  const bySlug = new Map<string, CatalogItemRow>(
    items.map((item) => [
      item.slug,
      {
        id: item.id,
        slug: item.slug,
        name: item.name,
        price: Number(item.priceUsd.toString()),
        billing: item.billing,
      },
    ]),
  );
  // Always in the website's usual order (STATE_LABELS), whatever order the database returns.
  const order = Object.keys(STATE_LABELS);
  const states = fees
    .filter((fee) => STATE_LABELS[fee.state])
    .sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state))
    .map((fee) => ({
      code: fee.state as string,
      id: fee.id,
      name: STATE_LABELS[fee.state] as string,
      fee: Number(fee.feeUsd.toString()),
    }));
  return { bySlug, states };
}
