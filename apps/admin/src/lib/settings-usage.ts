import { PRICE_SLUGS } from "@bizz2us/core";

/* What the website really reads from Settings, so the screen can say when something has no
   effect. Update this together with the website code. */

/** Catalog items whose price the website shows or charges. */
const SHOWN_SLUGS = new Set<string>([
  ...Object.values(PRICE_SLUGS).filter(
    (slug) => slug !== PRICE_SLUGS.expertCall,
  ),
  // Existing-company services (apps/web/src/lib/catalog.ts, MANAGE_ADDON_SLUGS).
  "ein",
  "virtual-bank",
  "office-address",
]);

export const catalogItemShown = (slug: string): boolean =>
  SHOWN_SLUGS.has(slug);

/** Setting keys a page reads. */
const USED_SETTINGS = new Set(["home.badge", "home.headline", "home.subline"]);

export const settingUsed = (key: string): boolean => USED_SETTINGS.has(key);
