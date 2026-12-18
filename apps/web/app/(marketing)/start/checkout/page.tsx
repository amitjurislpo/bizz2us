import { inrDisplayRate, quoteCheckout } from "@bizz2us/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import { Checkout } from "../../../../components/onboarding/Checkout";
import "../../../../components/onboarding/onboarding.css";
import {
  attachDraftToUser,
  formationFromDraft,
  readDraft,
} from "../../../../src/lib/onboarding-server";
import { loadFreshPricingCatalog } from "../../../../src/lib/pricing-server";
import { loadOfferedStates } from "../../../../src/lib/site-content";

export const metadata: Metadata = {
  title: "Checkout | Bizz2US",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id || session.user.role !== "CUSTOMER") {
    redirect("/start?step=account");
  }
  await attachDraftToUser(session.user.id);
  const draft = await readDraft(session.user.id);
  const formation = draft ? formationFromDraft(draft.data) : null;
  if (!draft || !formation) redirect("/start");
  if (!draft.data.industry) redirect("/start?step=industry");
  if (!(await loadOfferedStates())(formation.stateCode)) {
    redirect("/start?step=state");
  }

  // The summary is calculated on the server from the database prices.
  const quote = quoteCheckout(await loadFreshPricingCatalog(), {
    plan: draft.data.plan,
    billing: draft.data.billing,
    stateLabel: formation.stateLabel,
    entityLabel: formation.entityLabel,
  });
  return (
    <main className="jpo" data-page="checkout" id="app">
      <Checkout
        inrRate={inrDisplayRate(process.env.INR_DISPLAY_RATE)}
        quote={quote}
      />
    </main>
  );
}
