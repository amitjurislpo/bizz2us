/* Onboarding ("Start my business") data and rules shared by the browser and the server. */

import type { OneBilling, PlanId } from "./pricing.catalog.js";

export const INDUSTRIES = [
  "AI",
  "Contractor / Consultant",
  "E-Commerce",
  "Education",
  "Financial Services",
  "Food & Beverage",
  "Healthcare",
  "Import & Export",
  "IT & SaaS",
  "Manufacturing",
  "Marketing & Agency",
  "Media & Entertainment",
  "Real Estate",
  "Staffing & Recruiting",
  "Travel & Hospitality",
  "Warehouse & Logistics",
  "Other",
] as const;

export type FormationOptionId = "DE-LLC" | "WY-LLC" | "DE-CCORP" | "WY-CCORP";

export interface FormationOption {
  readonly id: FormationOptionId;
  /** Prisma StateCode */
  readonly stateCode: "DELAWARE" | "WYOMING";
  readonly stateLabel: string;
  /** Prisma EntityType */
  readonly entityType: "LLC" | "CCORP";
  readonly entityLabel: "LLC" | "C-Corp";
  readonly description: string;
  readonly tag?: string;
}

export const FORMATION_OPTIONS: readonly FormationOption[] = [
  {
    id: "DE-LLC",
    stateCode: "DELAWARE",
    stateLabel: "Delaware",
    entityType: "LLC",
    entityLabel: "LLC",
    description: "For LLCs due to lower annual costs and greater flexibility",
    tag: "Most popular",
  },
  {
    id: "WY-LLC",
    stateCode: "WYOMING",
    stateLabel: "Wyoming",
    entityType: "LLC",
    entityLabel: "LLC",
    description: "For LLCs due to lower annual costs and greater flexibility",
  },
  {
    id: "DE-CCORP",
    stateCode: "DELAWARE",
    stateLabel: "Delaware",
    entityType: "CCORP",
    entityLabel: "C-Corp",
    description: "For C-Corps due to their legal protections for shareholders",
    tag: "For investors",
  },
  {
    id: "WY-CCORP",
    stateCode: "WYOMING",
    stateLabel: "Wyoming",
    entityType: "CCORP",
    entityLabel: "C-Corp",
    description: "For C-Corps due to their legal protections for shareholders",
  },
];

export const ENTITY_ENDINGS = {
  LLC: ["LLC", "L.L.C.", "Limited Liability Company"],
  CCORP: ["Inc.", "Corp.", "Corporation"],
} as const;

export function formationOption(
  id: string | null | undefined,
): FormationOption | null {
  return FORMATION_OPTIONS.find((option) => option.id === id) ?? null;
}

export interface OnboardingDraftData {
  plan: PlanId;
  billing: OneBilling;
  industry: string;
  other: string;
  formation: FormationOptionId | "";
  name: string;
  ending: string;
  first: string;
  last: string;
}

export const EMPTY_DRAFT: OnboardingDraftData = {
  plan: "start",
  billing: "monthly",
  industry: "",
  other: "",
  formation: "",
  name: "",
  ending: "",
  first: "",
  last: "",
};

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

/** Keeps only known fields and values, so stored drafts are always well-formed. */
export function sanitizeDraft(
  input: unknown,
  /** Business types the visitor may pick (admin Settings); defaults to the launch list. */
  industries: readonly string[] = INDUSTRIES,
): OnboardingDraftData {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const formation = formationOption(text(raw.formation, 20));
  const industry = industries.includes(text(raw.industry, 120))
    ? text(raw.industry, 120)
    : "";
  const endings: readonly string[] = formation
    ? ENTITY_ENDINGS[formation.entityType]
    : [];
  const ending = text(raw.ending, 40);
  return {
    plan: raw.plan === "one" ? "one" : "start",
    billing: raw.billing === "once" ? "once" : "monthly",
    industry,
    other: industry === "Other" ? text(raw.other, 120).trim() : "",
    formation: formation?.id ?? "",
    name: text(raw.name, 80),
    ending: endings.includes(ending) ? ending : "",
    first: text(raw.first, 60),
    last: text(raw.last, 60),
  };
}

const ENDING_TYPED_IN_NAME =
  /\b(llc|l\.l\.c\.?|inc\.?|corp\.?|corporation|limited liability company)\s*$/i;

/** Company name check from the prototype. Empty is fine (decide later). */
export function validateCompanyName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  if (trimmed.length < 3) {
    return "A company name needs at least 3 characters, or leave it empty and decide later.";
  }
  if (ENDING_TYPED_IN_NAME.test(trimmed)) {
    return 'Leave off "LLC" or "Inc." here; choose it in Entity ending.';
  }
  return null;
}

export function companyDisplayName(draft: {
  name: string;
  ending: string;
}): string {
  const name = draft.name.trim();
  if (!name) return "";
  return draft.ending ? `${name} ${draft.ending}` : name;
}

/**
 * Old links (/start?flow=start&plan=starter&state=Delaware) → values for the new flow.
 * Only Delaware and Wyoming are mapped here; other states are ignored.
 */
export function draftFromLegacyParams(
  params: Readonly<Record<string, string | undefined>>,
): Partial<OnboardingDraftData> {
  const out: Partial<OnboardingDraftData> = {};
  if (params.plan === "one") out.plan = "one";
  else if (params.plan) out.plan = "start";
  if (params.billing === "once" || params.billing === "monthly") {
    out.billing = params.billing;
  }
  const state = (params.state ?? "").trim().toLowerCase();
  const ccorp =
    params.plan === "premium" ||
    params.type?.toLowerCase() === "ccorp" ||
    params.type?.toLowerCase() === "c-corp";
  if (state === "delaware") out.formation = ccorp ? "DE-CCORP" : "DE-LLC";
  else if (state === "wyoming") out.formation = ccorp ? "WY-CCORP" : "WY-LLC";
  return out;
}
