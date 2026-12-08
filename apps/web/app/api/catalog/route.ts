import { NextResponse } from "next/server";
import {
  GLOBAL_CONSULT_SLUG,
  MANAGE_ADDON_IDS,
  MANAGE_ADDON_SLUGS,
  loadCatalog,
} from "../../../src/lib/catalog";

export const dynamic = "force-dynamic";

/* Public prices for the existing-company and Global plan pages, read from the database so
   admin edits show up at once. */
export async function GET() {
  const { bySlug, states } = await loadCatalog();
  const addons = MANAGE_ADDON_IDS.flatMap((id) => {
    const item = bySlug.get(MANAGE_ADDON_SLUGS[id]);
    return item
      ? [{ id, name: item.name, price: item.price, billing: item.billing }]
      : [];
  });
  const consult = bySlug.get(GLOBAL_CONSULT_SLUG)?.price ?? null;
  return NextResponse.json(
    {
      addons,
      consult,
      states: states.map((s) => ({ name: s.name, fee: s.fee })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
