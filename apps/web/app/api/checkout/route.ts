import { calculatePricing, type PricingItem } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "../../../auth";
import {
  GLOBAL_CONSULT_SLUG,
  MANAGE_ADDON_IDS,
  MANAGE_ADDON_SLUGS,
  loadCatalog,
} from "../../../src/lib/catalog";
import { bankHelpUnlockedFor } from "../../../src/lib/portal-server";

const body = z.object({
  // New companies are formed through /start (onboarding). This route serves the
  // existing-company services and the Global plan consultation.
  flow: z.enum(["MANAGE", "GLOBAL"]),
  add: z
    .array(z.enum(MANAGE_ADDON_IDS))
    .max(MANAGE_ADDON_IDS.length)
    .default([]),
  company: z.string().trim().max(160).optional(),
});

/* Turns a signed-in customer's choices into an unpaid order. The browser only says WHAT was
   chosen; every price comes from the database here. The order is paid later, by the payment
   provider's server-side confirmation, never from this request. */
export async function POST(request: Request) {
  const session = await auth().catch(() => null);
  const userId = session?.user?.id;
  if (!userId || session?.user?.role !== "CUSTOMER") {
    return new NextResponse(null, { status: 401 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order." }, { status: 400 });
  }
  const d = parsed.data;

  // Bank account help is sold only after a company we formed has been approved by the state,
  // and only as a separate order from the dashboard (never with a new formation).
  if (d.add.includes("bank")) {
    if (d.flow !== "MANAGE" || !(await bankHelpUnlockedFor(userId))) {
      return NextResponse.json(
        {
          error:
            "Bank account assistance unlocks after your company is formed with us.",
        },
        { status: 400 },
      );
    }
  }

  const { bySlug } = await loadCatalog();
  const lines: { item: PricingItem; catalogItemId: string }[] = [];
  const line = (slug: string) => {
    const row = bySlug.get(slug);
    if (!row) throw new Error(`Catalog item ${slug} is not available`);
    lines.push({
      catalogItemId: row.id,
      item: {
        id: row.id,
        name: row.name,
        priceUsd: row.price,
        billing: row.billing,
      },
    });
  };

  let kind: "SERVICES" | "GLOBAL";
  try {
    if (d.flow === "GLOBAL") {
      kind = "GLOBAL";
      line(GLOBAL_CONSULT_SLUG);
    } else {
      kind = "SERVICES";
      for (const id of new Set(d.add)) line(MANAGE_ADDON_SLUGS[id]);
      if (lines.length === 0) {
        return NextResponse.json(
          { error: "Choose at least one service." },
          { status: 400 },
        );
      }
    }
  } catch {
    return NextResponse.json(
      { error: "These prices are not available right now." },
      { status: 409 },
    );
  }

  const priced = lines.map((l) => l.item);
  const quote = calculatePricing({
    plan: priced[0] as PricingItem,
    stateFee: { id: "none", name: "none", priceUsd: 0, billing: "ONE_TIME" },
    addOns: priced.slice(1),
  });
  // What the order page shows as "Total today": one-time items plus the first month of monthly ones.
  const totalUsd =
    quote.totalUsd + quote.recurringMonthlyUsd + quote.recurringYearlyUsd;
  if (!(totalUsd > 0)) {
    return NextResponse.json(
      { error: "This order has no amount to pay." },
      { status: 400 },
    );
  }

  // calculatePricing keeps the plan first, the (empty) state fee second, then add-ons;
  // the "none" line is dropped so only real lines are stored.
  const stored = quote.lines
    .map((l, i) => ({ l, from: i === 0 ? 0 : i - 1 }))
    .filter(({ l }) => l.id !== "none");

  const order = await prisma.$transaction(async (tx) => {
    return tx.order.create({
      data: {
        userId,
        companyId: null,
        kind,
        status: "DRAFT",
        totalUsd,
        items: {
          create: stored.map(({ l, from }) => ({
            catalogItemId: lines[from]?.catalogItemId ?? null,
            nameSnapshot: l.name,
            priceUsdSnapshot: l.unitPriceUsd,
            billing: l.billing,
            qty: l.quantity,
          })),
        },
      },
      select: { id: true },
    });
  });

  await prisma.auditLog.create({
    data: {
      actorId: userId,
      action: "ORDER_CREATED",
      entity: "Order",
      entityId: order.id,
      after: { kind, totalUsd },
    },
  });
  return NextResponse.json({ orderId: order.id });
}
