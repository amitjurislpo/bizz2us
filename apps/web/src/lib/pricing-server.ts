import {
  PRICE_SLUGS,
  buildPricingCatalog,
  type PriceRow,
  type PricingCatalog,
} from "@juris/core";
import { prisma } from "@juris/db";
import { connection } from "next/server";
import { cache } from "react";

const toCents = (value: { toString(): string } | null) =>
  value === null ? null : Math.round(Number(value.toString()) * 100);

/**
 * Safety net, not the source of prices: the approved prices (Amit, 2026-12-09), used only when the
 * database cannot give a price — e.g. the database has not run the migrations
 * 20261209000000_prices_in_database / _mailroom_prices / _registered_agent_price yet.
 * Keeps the public website up; every use is logged. Remove once all environments are migrated.
 */
const FALLBACK_ROWS: PriceRow[] = [
  { slug: PRICE_SLUGS.start, priceCents: 9_900, listCents: 39_900 },
  { slug: PRICE_SLUGS.oneOnce, priceCents: 199_900, listCents: null },
  { slug: PRICE_SLUGS.oneMonthly, priceCents: 19_900, listCents: 36_200 },
  { slug: PRICE_SLUGS.registeredAgent, priceCents: 28_900, listCents: null },
  {
    slug: PRICE_SLUGS.warehousingConsultation,
    priceCents: 9_900,
    listCents: null,
  },
  { slug: PRICE_SLUGS.expertCall, priceCents: 9_900, listCents: null },
  { slug: PRICE_SLUGS.accountingMonthly, priceCents: 19_900, listCents: null },
  { slug: PRICE_SLUGS.accountingYearly, priceCents: 199_000, listCents: null },
  {
    slug: PRICE_SLUGS.mailroomBasicMonthly,
    priceCents: 2_900,
    listCents: null,
  },
  {
    slug: PRICE_SLUGS.mailroomBasicYearly,
    priceCents: 26_100,
    listCents: null,
  },
  {
    slug: PRICE_SLUGS.mailroomPremiumMonthly,
    priceCents: 4_900,
    listCents: null,
  },
  {
    slug: PRICE_SLUGS.mailroomPremiumYearly,
    priceCents: 44_100,
    listCents: null,
  },
  { slug: PRICE_SLUGS.taxCcorp, priceCents: 169_900, listCents: null },
];

async function readPriceRows(): Promise<PriceRow[]> {
  try {
    const rows = await prisma.catalogItem.findMany({
      where: { active: true, slug: { in: Object.values(PRICE_SLUGS) } },
      select: { slug: true, priceUsd: true, listPriceUsd: true },
    });
    return rows.map((r) => ({
      slug: r.slug,
      priceCents: toCents(r.priceUsd) ?? 0,
      listCents: toCents(r.listPriceUsd),
    }));
  } catch (error) {
    console.error(
      "[pricing] could not read prices from the database; using the fallback prices. Run `prisma migrate deploy`.",
      error,
    );
    return [];
  }
}

/**
 * The website's prices, read from the database (CatalogItem rows edited in admin Settings).
 * Read on every request, so an admin change shows at once; cached for the rest of the request.
 * A price missing from the database falls back to FALLBACK_ROWS (logged), so pages still render.
 */
export const loadPricingCatalog = cache(async (): Promise<PricingCatalog> => {
  // Prices change in admin at any time: never bake them into a static page at build time.
  await connection();
  const fromDb = await readPriceRows();
  const have = new Set(fromDb.map((r) => r.slug));
  const missing = FALLBACK_ROWS.filter((r) => !have.has(r.slug));
  if (missing.length > 0 && fromDb.length > 0) {
    console.error(
      `[pricing] prices missing in the database, using fallback for: ${missing.map((r) => r.slug).join(", ")}`,
    );
  }
  return buildPricingCatalog([...fromDb, ...missing]);
});

/** Id of an active catalog row, for an order line. Throws if it was removed in admin. */
export async function catalogItemIdFor(slug: string): Promise<string> {
  const row = await prisma.catalogItem.findFirst({
    where: { slug, active: true },
    select: { id: true },
  });
  if (!row) throw new Error(`Catalog item ${slug} is not available`);
  return row.id;
}
