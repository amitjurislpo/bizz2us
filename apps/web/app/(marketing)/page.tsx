import { fillPriceTokens } from "@juris/core";
import { loadPricingCatalog } from "../../src/lib/pricing-server";
import type { Metadata } from "next";
import { preload } from "react-dom";
import { FinalPage } from "../../components/marketing/final/Shell";
import { FINAL_PAGES } from "../../components/marketing/final/generated";
import { HERO_PHOTO_SRC } from "../../components/marketing/hero/photo-markup";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Your USA Business. Built Beyond Borders. | Juris Consultants USA",
    description: fillPriceTokens(
      "Form your US LLC or C-Corp from {{price:start}}. Incorporation, EIN, bookkeeping, taxes, warehousing and fulfilment for founders expanding to the USA.",
      await loadPricingCatalog(),
    ),
  };
}

export default function Page() {
  return <FinalPage html={FINAL_PAGES.home} page="home" />;
}
