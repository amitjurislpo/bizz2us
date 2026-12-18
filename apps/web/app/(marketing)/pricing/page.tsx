import { PRICING_DRAFT } from "@bizz2us/core";
import type { Metadata } from "next";
import { PricingView } from "../../../components/onboarding/PricingView";
import { loadPricingCatalog } from "../../../src/lib/pricing-server";
import "../../../components/onboarding/onboarding.css";

export const metadata: Metadata = {
  title: "Pricing | Bizz2US",
  description:
    "Start your US company for a one-time fee, or run it with Bizz2US One: formation, registered agent, mailroom, accounting and tax filing in one plan.",
};

export default async function Page() {
  const prices = await loadPricingCatalog();
  return (
    <main className="jpo" data-page="pricing" id="app">
      <PricingView catalog={prices} draft={PRICING_DRAFT} />
    </main>
  );
}
