import {
  EMPTY_DRAFT,
  FORMATION_OPTIONS,
  draftFromLegacyParams,
  formationOption,
  sanitizeDraft,
} from "@bizz2us/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "../../../auth";
import { FinalPage } from "../../../components/marketing/final/Shell";
import { FINAL_PAGES } from "../../../components/marketing/final/generated";
import { Onboarding } from "../../../components/onboarding/Onboarding";
import { STEP_KEYS } from "../../../components/onboarding/steps";
import "../../../components/onboarding/onboarding.css";
import { readDraft } from "../../../src/lib/onboarding-server";
import { loadPricingCatalog } from "../../../src/lib/pricing-server";
import { bankHelpUnlockedFor } from "../../../src/lib/portal-server";
import {
  loadBusinessTypes,
  loadOfferedStates,
} from "../../../src/lib/site-content";

export const metadata: Metadata = {
  title: "Start your US company | Bizz2US",
  description:
    "Tell us about your business, pick a state and name, create your account and pay securely. About 2 minutes.",
};
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const flow = one(params.flow);
  const session = await auth().catch(() => null);

  // "Manage your business" (existing company) and the global flow keep the existing order pages,
  // which still need a login first.
  if (flow === "manage" || flow === "global") {
    if (!session?.user?.id) {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (typeof value === "string") query.set(key, value);
      }
      redirect(`/login?next=${encodeURIComponent(`/start?${query}`)}`);
    }
    const bankUnlocked =
      session.user.role === "CUSTOMER"
        ? await bankHelpUnlockedFor(session.user.id)
        : false;
    return (
      <FinalPage
        account={{
          name: session.user.name ?? "",
          email: session.user.email ?? "",
          bankUnlocked,
        }}
        html={FINAL_PAGES.start}
        page="start"
      />
    );
  }

  // New "Start my business" flow: open to everyone, account is created in step 6.
  const customer =
    session?.user?.id && session.user.role === "CUSTOMER" ? session.user : null;
  const stored = await readDraft(customer?.id ?? null);
  const fromLink = draftFromLegacyParams({
    plan: one(params.plan),
    billing: one(params.billing),
    state: one(params.state),
    type: one(params.type),
  });
  const [first = "", ...rest] = (customer?.name ?? "").trim().split(/\s+/);
  const base = stored?.data ?? EMPTY_DRAFT;
  const [industries, offeredStates] = await Promise.all([
    loadBusinessTypes(),
    loadOfferedStates(),
  ]);
  const initial = sanitizeDraft(
    {
      ...base,
      ...(customer && !base.first ? { first, last: rest.join(" ") } : {}),
      ...fromLink,
    },
    industries,
  );
  // A state that was switched off since the answer was saved (or linked) has to be picked again.
  const picked = formationOption(initial.formation);
  if (picked && !offeredStates(picked.stateCode)) {
    initial.formation = "";
    initial.ending = "";
  }
  const formations = FORMATION_OPTIONS.filter((option) =>
    offeredStates(option.stateCode),
  ).map((option) => option.id);
  const stepKey = one(params.step) ?? "";
  // An old link that already names a plan and state skips the intro.
  const legacy = flow === "start" || Boolean(fromLink.formation);
  const initialStep = Math.max(
    0,
    STEP_KEYS.indexOf(stepKey as (typeof STEP_KEYS)[number]),
    legacy && fromLink.formation ? 1 : 0,
  );

  return (
    <main className="jpo" data-page="onboarding" id="app">
      <Onboarding
        catalog={await loadPricingCatalog()}
        account={{
          loggedIn: Boolean(customer),
          google: Boolean(customer) && one(params.google) === "1",
          first,
          last: rest.join(" "),
          email: customer?.email ?? "",
        }}
        googleOn={Boolean(
          process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
        )}
        formations={formations}
        industries={industries}
        initial={initial}
        initialStep={initialStep}
        saveOnMount={Object.keys(fromLink).length > 0}
      />
    </main>
  );
}
