import {
  ConsoleEmailAdapter,
  EMPTY_DRAFT,
  MockPaymentProvider,
  ResendEmailAdapter,
  formationOption,
  sanitizeDraft,
  type EmailAdapter,
  type OnboardingDraftData,
} from "@juris/core";
import { Prisma, prisma } from "@juris/db";
import { cookies } from "next/headers";

export const DRAFT_COOKIE = "juris_onboarding";
const DRAFT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

/** Order tags used by this flow. */
export const TAG_PLAN_START = "plan:start";
export const TAG_PLAN_ONE = "plan:one";
/** Start plan: registered agent must be bought separately before filing. */
export const TAG_RA_REQUIRED = "ra:required";
export const TAG_RA_INCLUDED = "ra:included";
export const TAG_RA_ADDON = "ra:addon";

export const CATALOG = {
  start: { slug: "start-plan", name: "Start", type: "PLAN" },
  one: { slug: "juris-one", name: "Juris One", type: "PLAN" },
  registeredAgent: {
    slug: "registered-agent",
    name: "Registered agent",
    type: "ADDON",
  },
} as const;

export interface StoredDraft {
  id: string;
  userId: string | null;
  orderId: string | null;
  data: OnboardingDraftData;
}

function toStored(row: {
  id: string;
  userId: string | null;
  orderId: string | null;
  data: Prisma.JsonValue;
}): StoredDraft {
  return {
    id: row.id,
    userId: row.userId,
    orderId: row.orderId,
    data: sanitizeDraft(row.data),
  };
}

/**
 * The visitor's open (unpaid) draft: the one in this browser's cookie, else the newest open
 * draft of the signed-in user. A cookie draft that belongs to another user is ignored.
 */
export async function readDraft(
  userId: string | null,
): Promise<StoredDraft | null> {
  const jar = await cookies();
  const id = jar.get(DRAFT_COOKIE)?.value;
  if (id) {
    const row = await prisma.onboardingDraft.findUnique({ where: { id } });
    if (
      row &&
      row.orderId === null &&
      (row.userId === null || row.userId === userId)
    ) {
      return toStored(row);
    }
  }
  if (userId) {
    const row = await prisma.onboardingDraft.findFirst({
      where: { userId, orderId: null },
      orderBy: { updatedAt: "desc" },
    });
    if (row) return toStored(row);
  }
  return null;
}

/** Saves the answers (creating the draft and its cookie the first time). */
export async function writeDraft(
  data: Partial<OnboardingDraftData>,
  userId: string | null,
): Promise<StoredDraft> {
  const existing = await readDraft(userId);
  const merged = sanitizeDraft({
    ...(existing?.data ?? EMPTY_DRAFT),
    ...data,
  });
  const json = merged as unknown as Prisma.InputJsonObject;
  const row = existing
    ? await prisma.onboardingDraft.update({
        where: { id: existing.id },
        data: { data: json, ...(userId ? { userId } : {}) },
      })
    : await prisma.onboardingDraft.create({
        data: { data: json, userId },
      });
  const jar = await cookies();
  if (jar.get(DRAFT_COOKIE)?.value !== row.id) {
    jar.set(DRAFT_COOKIE, row.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: DRAFT_COOKIE_MAX_AGE,
    });
  }
  return toStored(row);
}

/** After sign-up or login: the browser's draft now belongs to this user. */
export async function attachDraftToUser(userId: string): Promise<void> {
  const jar = await cookies();
  const id = jar.get(DRAFT_COOKIE)?.value;
  if (!id) return;
  await prisma.onboardingDraft.updateMany({
    where: { id, userId: null, orderId: null },
    data: { userId },
  });
}

/**
 * The order line needs a catalog row (foreign key). The price itself always comes from
 * packages/core/src/pricing.catalog.ts; the row's price is kept in step for the admin view.
 */
export async function ensureCatalogItem(
  key: keyof typeof CATALOG,
  priceCents: number,
  billing: "ONE_TIME" | "MONTHLY" | "YEARLY",
): Promise<string> {
  const def = CATALOG[key];
  const priceUsd = new Prisma.Decimal(priceCents).div(100);
  const row = await prisma.catalogItem.upsert({
    where: { slug: def.slug },
    update: { priceUsd, billing, active: true },
    create: {
      slug: def.slug,
      name: def.name,
      type: def.type,
      priceUsd,
      billing,
      active: true,
      description: "Draft price from the new pricing config",
    },
    select: { id: true },
  });
  return row.id;
}

/** Resend when configured, the console in local development, otherwise nothing. */
export function emailAdapter(): EmailAdapter | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  if (apiKey && from) return new ResendEmailAdapter({ apiKey, from });
  if (process.env.NODE_ENV !== "production") return new ConsoleEmailAdapter();
  return null;
}

/** Sends an email and records it in EmailLog. Never throws (an email must not break a payment). */
export async function sendLoggedEmail(input: {
  to: string;
  subject: string;
  text: string;
  template: string;
  orderId?: string;
}): Promise<void> {
  let status: "SENT" | "FAILED" = "FAILED";
  try {
    const adapter = emailAdapter();
    if (adapter) {
      await adapter.send({
        to: input.to,
        subject: input.subject,
        text: input.text,
      });
      status = "SENT";
    }
  } catch (error) {
    console.error("Email failed", input.template, error);
  }
  try {
    await prisma.emailLog.create({
      data: {
        to: input.to,
        template: input.template,
        orderId: input.orderId ?? null,
        status,
      },
    });
  } catch {
    // logging must never break the flow
  }
}

export type MockPayResult =
  { ok: true; paymentRef: string } | { ok: false; error: string };

/**
 * Test-site payment for an unpaid order. Only the provider's server-side answer marks the order
 * PAID (DRAFT → PAID once, so a double click cannot pay twice). With Stripe this becomes the
 * Payment Element + a signed webhook; card data never reaches our server.
 */
export async function payOrderWithMock(
  orderId: string,
  userId: string,
  method: string,
): Promise<MockPayResult> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: { id: true, status: true, totalUsd: true },
  });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "DRAFT") {
    return { ok: false, error: "This order is already paid." };
  }
  const mode = process.env.MOCK_PAYMENT_MODE === "fail" ? "fail" : "success";
  const session = await new MockPaymentProvider(mode).createPayment({
    orderId: order.id,
    amountUsd: Number(order.totalUsd.toString()),
    currency: "USD",
  });
  if (session.status !== "SUCCEEDED") {
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "MOCK",
        providerRef: `${session.id}_failed_${Date.now()}`,
        amount: order.totalUsd,
        status: "FAILED",
        rawEvent: { mock: true, method },
      },
    });
    return {
      ok: false,
      error: "The payment did not go through. Please try again.",
    };
  }
  const paid = await prisma.$transaction(async (tx) => {
    const moved = await tx.order.updateMany({
      where: { id: order.id, userId, status: "DRAFT" },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (moved.count !== 1) return false;
    await tx.payment.create({
      data: {
        orderId: order.id,
        provider: "MOCK",
        providerRef: session.id,
        amount: order.totalUsd,
        status: "SUCCEEDED",
        rawEvent: { mock: true, method },
      },
    });
    await tx.orderStatusChange.create({
      data: {
        orderId: order.id,
        fromStatus: "DRAFT",
        toStatus: "PAID",
        actorId: userId,
        reason: "Payment received",
      },
    });
    return true;
  });
  if (!paid) return { ok: false, error: "This order is already paid." };
  await prisma.auditLog.create({
    data: {
      actorId: userId,
      action: "ORDER_PAID",
      entity: "Order",
      entityId: order.id,
      after: { provider: "MOCK", method },
    },
  });
  return { ok: true, paymentRef: session.id };
}

/**
 * Registered agent state of a company formed through the Start plan:
 * "not-required" (Juris One or older orders), "paid", or "missing".
 */
export async function registeredAgentStatus(
  companyId: string,
): Promise<"not-required" | "paid" | "missing"> {
  const orders = await prisma.order.findMany({
    where: { companyId, status: { not: "DRAFT" } },
    select: { tags: true },
  });
  if (orders.some((o) => o.tags.includes(TAG_RA_ADDON))) return "paid";
  if (orders.some((o) => o.tags.includes(TAG_RA_REQUIRED))) return "missing";
  return "not-required";
}

/** Companies of this customer that still need the registered agent before filing. */
export async function companiesMissingAgent(
  userId: string,
): Promise<
  { companyId: string; name: string; state: string; orderId: string }[]
> {
  const orders = await prisma.order.findMany({
    where: {
      userId,
      status: { not: "DRAFT" },
      tags: { has: TAG_RA_REQUIRED },
      companyId: { not: null },
    },
    select: {
      id: true,
      company: {
        select: {
          id: true,
          name: true,
          state: true,
          orders: {
            where: { status: { not: "DRAFT" }, tags: { has: TAG_RA_ADDON } },
            select: { id: true },
          },
        },
      },
    },
  });
  return orders
    .filter((o) => o.company && o.company.orders.length === 0)
    .map((o) => ({
      companyId: o.company!.id,
      name: o.company!.name,
      state: o.company!.state,
      orderId: o.id,
    }));
}

export function formationFromDraft(data: OnboardingDraftData) {
  return formationOption(data.formation);
}
