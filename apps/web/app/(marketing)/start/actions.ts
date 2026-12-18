"use server";

import {
  PRICE_SLUGS,
  companyDisplayName,
  formatUsd,
  isValidEmail,
  passwordMeetsRules,
  quoteCheckout,
  quoteRegisteredAgent,
  validateCompanyName,
  type OnboardingDraftData,
} from "@bizz2us/core";
import { Prisma, prisma } from "@bizz2us/db";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { auth, signIn } from "../../../auth";
import {
  DRAFT_COOKIE,
  TAG_PLAN_ONE,
  TAG_PLAN_START,
  TAG_RA_ADDON,
  TAG_RA_INCLUDED,
  TAG_RA_REQUIRED,
  attachDraftToUser,
  formationFromDraft,
  payOrderWithMock,
  readDraft,
  registeredAgentStatus,
  sendLoggedEmail,
  writeDraft,
} from "../../../src/lib/onboarding-server";
import { orderRef } from "../../../src/lib/portal";
import { clearFailures } from "../../../src/lib/rate-limit";
import {
  catalogItemIdFor,
  loadFreshPricingCatalog,
} from "../../../src/lib/pricing-server";
import { loadOfferedStates } from "../../../src/lib/site-content";
import { siteUrl } from "../../../src/lib/site-url";

async function customer(): Promise<{
  id: string;
  email: string;
  name: string | null;
} | null> {
  const session = await auth().catch(() => null);
  if (!session?.user?.id || session.user.role !== "CUSTOMER") return null;
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name: session.user.name ?? null,
  };
}

/* ---------------- onboarding answers ---------------- */

/** Saves the answers as the visitor goes (no account needed). */
export async function saveDraftAction(
  data: Partial<OnboardingDraftData>,
): Promise<{ ok: boolean }> {
  try {
    const user = await customer();
    await writeDraft(data, user?.id ?? null);
    return { ok: true };
  } catch (error) {
    console.error("saveDraftAction", error);
    return { ok: false };
  }
}

/* ---------------- account ---------------- */

export type AccountResult =
  { ok: true } | { ok: false; error: string; exists?: boolean };

const VERIFY_PREFIX = "verify-email:";

async function sendVerifyEmail(email: string, name: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await prisma.verificationToken.create({
    data: {
      identifier: `${VERIFY_PREFIX}${email}`,
      token: createHash("sha256").update(token).digest("hex"),
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  const origin = process.env.AUTH_URL?.replace(/\/$/, "") || siteUrl;
  const link = `${origin}/api/auth/verify-email?email=${encodeURIComponent(email)}&token=${token}`;
  await sendLoggedEmail({
    to: email,
    template: "verify-email",
    subject: "Confirm your email for Bizz2US",
    text: [
      `Hello ${name},`,
      "",
      "Please confirm your email address to finish setting up your account:",
      link,
      "",
      "The link works for 24 hours. If you did not create this account, ignore this email.",
    ].join("\n"),
  });
}

/** Step 6 "Finish your account setup" with email + password. */
export async function createAccountAction(input: {
  first: string;
  last: string;
  email: string;
  password: string;
}): Promise<AccountResult> {
  if (await customer()) return { ok: true };
  const first = String(input.first ?? "")
    .trim()
    .slice(0, 60);
  const last = String(input.last ?? "")
    .trim()
    .slice(0, 60);
  const email = String(input.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(input.password ?? "");
  if (!first || !last) return { ok: false, error: "Enter your full name." };
  if (!isValidEmail(email)) {
    return { ok: false, error: "Enter a valid email address" };
  }
  if (!passwordMeetsRules(password)) {
    return { ok: false, error: "Choose a password that meets every rule." };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false,
      exists: true,
      error: "You already have an account",
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  let userId: string;
  try {
    const user = await prisma.user.create({
      data: {
        email,
        name: `${first} ${last}`,
        passwordHash,
        role: "CUSTOMER",
        status: "ACTIVE",
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { ok: false, exists: true, error: "You already have an account" };
    }
    throw error;
  }

  await attachDraftToUser(userId);
  await writeDraft({ first, last }, userId);
  // Wrong tries made against this address before the account existed must not block it.
  await clearFailures(`password:${email}`);
  try {
    await signIn("password", { email, password, redirect: false });
  } catch (error) {
    console.error("sign in after sign-up failed", error);
    return {
      ok: false,
      error: "Your account was created, but signing in failed. Please log in.",
    };
  }
  await prisma.auditLog.create({
    data: {
      actorId: userId,
      action: "ACCOUNT_CREATED",
      entity: "User",
      entityId: userId,
      after: { method: "password", source: "onboarding" },
    },
  });
  await sendVerifyEmail(email, first);
  return { ok: true };
}

/** "Continue with Google": back to the account step after Google signs the visitor in. */
export async function googleStartAction(): Promise<void> {
  await signIn("google", { redirectTo: "/start?step=account&google=1" });
}

/** Google path: first and last name stay editable. */
export async function updateNamesAction(input: {
  first: string;
  last: string;
}): Promise<AccountResult> {
  const user = await customer();
  if (!user) return { ok: false, error: "Please sign in again." };
  const first = String(input.first ?? "")
    .trim()
    .slice(0, 60);
  const last = String(input.last ?? "")
    .trim()
    .slice(0, 60);
  if (!first || !last) return { ok: false, error: "Enter your full name." };
  await prisma.user.update({
    where: { id: user.id },
    data: { name: `${first} ${last}` },
  });
  await attachDraftToUser(user.id);
  await writeDraft({ first, last }, user.id);
  return { ok: true };
}

/* ---------------- checkout ---------------- */

const METHOD_LABELS = {
  card: "Card",
  amazon: "Amazon Pay",
  cashapp: "Cash App Pay",
} as const;
export type PayMethod = keyof typeof METHOD_LABELS;

export type PayResult =
  { ok: true; orderId: string } | { ok: false; error: string };

class DraftAlreadyUsed extends Error {}

/**
 * Creates the order from the saved answers and pays it. Every amount is calculated here from the
 * price config; the browser only says which payment method was picked (never card data).
 */
export async function payAction(input: {
  method: PayMethod;
  currency: "usd" | "inr";
}): Promise<PayResult> {
  const user = await customer();
  if (!user) return { ok: false, error: "Please sign in again." };
  const method: PayMethod = Object.hasOwn(METHOD_LABELS, input.method)
    ? input.method
    : "card";

  const draft = await readDraft(user.id);
  const formation = draft ? formationFromDraft(draft.data) : null;
  if (!draft || !formation) {
    return {
      ok: false,
      error: "We could not find your onboarding answers. Please start again.",
    };
  }
  if (!(await loadOfferedStates())(formation.stateCode)) {
    return {
      ok: false,
      error: `We are not forming companies in ${formation.stateLabel} right now. Please choose another state.`,
    };
  }
  if (validateCompanyName(draft.data.name)) {
    return { ok: false, error: "Please fix the company name first." };
  }

  const prices = await loadFreshPricingCatalog();
  const quote = quoteCheckout(prices, {
    plan: draft.data.plan,
    billing: draft.data.billing,
    stateLabel: formation.stateLabel,
    entityLabel: formation.entityLabel,
  });
  const catalogItemId = await catalogItemIdFor(
    draft.data.plan === "start"
      ? PRICE_SLUGS.start
      : draft.data.billing === "once"
        ? PRICE_SLUGS.oneOnce
        : PRICE_SLUGS.oneMonthly,
  );
  const totalUsd = new Prisma.Decimal(quote.totalCents).div(100);
  const industry =
    draft.data.industry === "Other" && draft.data.other
      ? `Other: ${draft.data.other}`
      : draft.data.industry || null;
  const tags =
    draft.data.plan === "one"
      ? [TAG_PLAN_ONE, `billing:${draft.data.billing}`, TAG_RA_INCLUDED]
      : [TAG_PLAN_START, TAG_RA_REQUIRED];

  const created = await prisma
    .$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          userId: user.id,
          name: draft.data.name.trim() || "Name to be decided",
          nameEnding: draft.data.ending || null,
          industry,
          state: formation.stateCode,
          entityType: formation.entityType,
          address: {},
        },
        select: { id: true },
      });
      const order = await tx.order.create({
        data: {
          userId: user.id,
          companyId: company.id,
          kind: "FORMATION",
          status: "DRAFT",
          totalUsd,
          tags,
          items: {
            create: [
              {
                catalogItemId,
                nameSnapshot: quote.lineName,
                priceUsdSnapshot: totalUsd,
                billing: quote.lineBilling,
              },
            ],
          },
        },
        select: { id: true },
      });
      // Claim the draft in the same transaction: of several parallel "Pay" requests only one
      // keeps its order, the others roll back before any payment is made.
      const claim = await tx.onboardingDraft.updateMany({
        where: { id: draft.id, orderId: null },
        data: { orderId: order.id, userId: user.id },
      });
      if (claim.count !== 1) throw new DraftAlreadyUsed();
      return { orderId: order.id, companyId: company.id };
    })
    .catch((error: unknown) => {
      if (error instanceof DraftAlreadyUsed) return null;
      throw error;
    });
  if (!created) {
    return {
      ok: false,
      error: "This order is already being processed. Check My Orders.",
    };
  }

  const paid = await payOrderWithMock(
    created.orderId,
    user.id,
    METHOD_LABELS[method],
  );
  if (!paid.ok) {
    // Nothing was charged: remove the unpaid order and free the draft so a retry starts clean.
    await prisma.$transaction([
      prisma.onboardingDraft.updateMany({
        where: { id: draft.id, orderId: created.orderId },
        data: { orderId: null },
      }),
      prisma.order.deleteMany({
        where: { id: created.orderId, status: "DRAFT" },
      }),
      prisma.company.deleteMany({
        where: { id: created.companyId, orders: { none: {} } },
      }),
    ]);
    return { ok: false, error: paid.error };
  }

  (await cookies()).delete(DRAFT_COOKIE);

  const ref = orderRef(created.orderId);
  const company = companyDisplayName(draft.data) || "Name to be decided";
  await sendLoggedEmail({
    to: user.email,
    template: "payment-success",
    orderId: created.orderId,
    subject: `Payment received · order ${ref}`,
    text: [
      `Hello ${draft.data.first || user.name || "there"},`,
      "",
      `Thank you. We received your payment for order ${ref}.`,
      "",
      "Receipt",
      `Plan: ${quote.lineName}`,
      `Company: ${company} · ${formation.stateLabel} ${formation.entityLabel}`,
      `Paid: ${formatUsd(quote.totalCents)} (USD) · ${METHOD_LABELS[method]}`,
      quote.note ? `\n${quote.note}` : "",
      draft.data.plan === "start"
        ? `\nNext: add your registered agent (${formatUsd(prices.registeredAgent.yearlyPerStateCents)} a year). We cannot file your company until it is added.`
        : "",
      "",
      "Follow every step in your dashboard.",
    ]
      .filter((line) => line !== "")
      .join("\n"),
  });
  return { ok: true, orderId: created.orderId };
}

/* ---------------- registered agent add-on ---------------- */

export async function addRegisteredAgentAction(input: {
  orderId: string;
  method: PayMethod;
}): Promise<PayResult> {
  const user = await customer();
  if (!user) return { ok: false, error: "Please sign in again." };
  const formationOrder = await prisma.order.findFirst({
    where: {
      id: String(input.orderId ?? ""),
      userId: user.id,
      status: { not: "DRAFT" },
      tags: { has: TAG_RA_REQUIRED },
    },
    select: {
      id: true,
      company: { select: { id: true, state: true } },
    },
  });
  if (!formationOrder?.company) return { ok: false, error: "Order not found." };
  const company = formationOrder.company;
  if ((await registeredAgentStatus(company.id)) === "paid") {
    return { ok: true, orderId: formationOrder.id };
  }
  const stateLabel =
    company.state.charAt(0) + company.state.slice(1).toLowerCase();
  const quote = quoteRegisteredAgent(
    await loadFreshPricingCatalog(),
    stateLabel,
  );
  const catalogItemId = await catalogItemIdFor(PRICE_SLUGS.registeredAgent);
  const totalUsd = new Prisma.Decimal(quote.totalCents).div(100);
  // One add-on order per company: the lock makes parallel requests take turns, so later ones
  // find the first order and reuse it (it can only move from DRAFT to PAID once).
  const order = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${company.id}))`;
    const existing = await tx.order.findFirst({
      where: { companyId: company.id, tags: { has: TAG_RA_ADDON } },
      select: { id: true, status: true },
    });
    if (existing) return existing;
    return tx.order.create({
      data: {
        userId: user.id,
        companyId: company.id,
        kind: "SERVICES",
        status: "DRAFT",
        totalUsd,
        tags: [TAG_RA_ADDON],
        items: {
          create: [
            {
              catalogItemId,
              nameSnapshot: quote.lineName,
              priceUsdSnapshot: totalUsd,
              billing: quote.lineBilling,
            },
          ],
        },
      },
      select: { id: true, status: true },
    });
  });
  if (order.status !== "DRAFT") return { ok: true, orderId: order.id };
  const method: PayMethod = Object.hasOwn(METHOD_LABELS, input.method)
    ? input.method
    : "card";
  const paid = await payOrderWithMock(order.id, user.id, METHOD_LABELS[method]);
  if (!paid.ok) {
    // A parallel request may have paid this same order a moment earlier.
    const removed = await prisma.order.deleteMany({
      where: { id: order.id, status: "DRAFT" },
    });
    return removed.count === 0
      ? { ok: true, orderId: order.id }
      : { ok: false, error: paid.error };
  }
  await sendLoggedEmail({
    to: user.email,
    template: "payment-success",
    orderId: order.id,
    subject: `Registered agent added · order ${orderRef(order.id)}`,
    text: [
      "Hello,",
      "",
      `We received ${formatUsd(quote.totalCents)} for your registered agent in ${stateLabel} (12 months).`,
      "We can now file your company with the state.",
    ].join("\n"),
  });
  return { ok: true, orderId: order.id };
}
