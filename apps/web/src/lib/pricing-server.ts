import {
  PRICE_SLUGS,
  buildPricingCatalog,
  type PricingCatalog,
} from "@juris/core";
import { prisma } from "@juris/db";
import { connection } from "next/server";
import { cache } from "react";

const toCents = (value: { toString(): string } | null) =>
  value === null ? null : Math.round(Number(value.toString()) * 100);

/**
 * The website's prices, read from the database (CatalogItem rows edited in admin Settings).
 * Read on every request, so an admin change shows at once; cached for the rest of the request.
 */
export const loadPricingCatalog = cache(async (): Promise<PricingCatalog> => {
  // Prices change in admin at any time: never bake them into a static page at build time.
  await connection();
  const rows = await prisma.catalogItem.findMany({
    where: { active: true, slug: { in: Object.values(PRICE_SLUGS) } },
    select: { slug: true, priceUsd: true, listPriceUsd: true },
  });
  return buildPricingCatalog(
    rows.map((r) => ({
      slug: r.slug,
      priceCents: toCents(r.priceUsd) ?? 0,
      listCents: toCents(r.listPriceUsd),
    })),
  );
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
