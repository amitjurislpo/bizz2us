import { PRICING_DRAFT } from "@juris/core";
import type { Metadata } from "next";
import { PricingView } from "../../../components/onboarding/PricingView";
import "../../../components/onboarding/onboarding.css";

export const metadata: Metadata = {
  title: "Pricing | Juris Consultants USA",
  description:
    "Start your US company for a one-time fee, or run it with Juris One: formation, registered agent, mailroom, accounting and tax filing in one plan.",
};

export default function Page() {
  return (
    <main className="jpo" data-page="pricing" id="app">
      <PricingView draft={PRICING_DRAFT} />
    </main>
  );
}
