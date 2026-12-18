import {
  PRICE_SLUGS,
  buildPricingCatalog,
  type PriceRow,
  type PricingCatalog,
} from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { unstable_cache } from "next/cache";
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

async function queryPriceRows(): Promise<PriceRow[]> {
  const rows = await prisma.catalogItem.findMany({
    where: { active: true, slug: { in: Object.values(PRICE_SLUGS) } },
    select: { slug: true, priceUsd: true, listPriceUsd: true },
  });
  return rows.map((r) => ({
    slug: r.slug,
    priceCents: toCents(r.priceUsd) ?? 0,
    listCents: toCents(r.listPriceUsd),
  }));
}

/**
 * Database rows only, shared between requests for 60 seconds. A failed or empty read throws, so
 * neither an error nor the fallback prices are ever cached.
 */
const cachedPriceRows = unstable_cache(
  async () => {
    const rows = await queryPriceRows();
    if (rows.length === 0) throw new Error("No prices in the database");
    return rows;
  },
  ["price-rows"],
  { revalidate: 60 },
);

async function readPriceRows(
  query: () => Promise<PriceRow[]>,
): Promise<PriceRow[]> {
  try {
    return await query();
  } catch (error) {
    console.error(
      "[pricing] could not read prices from the database; using the fallback prices. Run `prisma migrate deploy`.",
      error,
    );
    return [];
  }
}

async function buildCatalog(
  query: () => Promise<PriceRow[]>,
): Promise<PricingCatalog> {
  // Prices change in admin at any time: never bake them into a static page at build time.
  await connection();
  const fromDb = await readPriceRows(query);
  const have = new Set(fromDb.map((r) => r.slug));
  const missing = FALLBACK_ROWS.filter((r) => !have.has(r.slug));
  if (missing.length > 0 && fromDb.length > 0) {
    console.error(
      `[pricing] prices missing in the database, using fallback for: ${missing.map((r) => r.slug).join(", ")}`,
    );
  }
  return buildPricingCatalog([...fromDb, ...missing]);
}

/**
 * Prices for pages that only show them (CatalogItem rows edited in admin Settings). An admin
 * change shows within 60 seconds. A price missing from the database falls back to FALLBACK_ROWS
 * (logged), so pages still render.
 */
export const loadPricingCatalog = cache(() => buildCatalog(cachedPriceRows));

/** Prices read from the database now: use wherever an amount is charged or confirmed. */
export const loadFreshPricingCatalog = cache(() =>
  buildCatalog(queryPriceRows),
);

/** Id of an active catalog row, for an order line. Throws if it was removed in admin. */
export async function catalogItemIdFor(slug: string): Promise<string> {
  const row = await prisma.catalogItem.findFirst({
    where: { slug, active: true },
    select: { id: true },
  });
  if (!row) throw new Error(`Catalog item ${slug} is not available`);
  return row.id;
}
