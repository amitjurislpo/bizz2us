import { ENTITY_ENDINGS, FORMATION_OPTIONS } from "@juris/core";
import { prisma } from "@juris/db";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth } from "../../../../auth";
import { Success } from "../../../../components/onboarding/Success";
import "../../../../components/onboarding/onboarding.css";
import {
  TAG_PLAN_ONE,
  registeredAgentStatus,
} from "../../../../src/lib/onboarding-server";
import { orderRef } from "../../../../src/lib/portal";
import { loadPricingCatalog } from "../../../../src/lib/pricing-server";

export const metadata: Metadata = {
  title: "Payment successful | Juris Consultants USA",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const METHODS = {
  Card: "card",
  "Amazon Pay": "amazon",
  "Cash App Pay": "cashapp",
} as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; paid?: string }>;
}) {
  const { order: orderId, paid } = await searchParams;
  const session = await auth().catch(() => null);
  if (!session?.user?.id || session.user.role !== "CUSTOMER") {
    redirect(
      `/login?next=${encodeURIComponent(`/start/success?order=${orderId ?? ""}`)}`,
    );
  }
  if (!orderId) redirect("/account/dashboard");

  // userId filter: customers only ever see their own order.
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId: session.user.id,
      kind: "FORMATION",
      status: { not: "DRAFT" },
    },
    select: {
      id: true,
      tags: true,
      totalUsd: true,
      items: { select: { nameSnapshot: true }, take: 1 },
      payments: {
        where: { status: "SUCCEEDED" },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { rawEvent: true },
      },
      company: {
        select: {
          id: true,
          name: true,
          nameEnding: true,
          state: true,
          entityType: true,
        },
      },
      user: { select: { name: true, email: true } },
    },
  });
  if (!order?.company) notFound();

  const company = order.company;
  const option = FORMATION_OPTIONS.find(
    (o) => o.stateCode === company.state && o.entityType === company.entityType,
  );
  const stateLabel =
    option?.stateLabel ??
    company.state.charAt(0) + company.state.slice(1).toLowerCase();
  const entityLabel =
    option?.entityLabel ?? (company.entityType === "CCORP" ? "C-Corp" : "LLC");
  const decided = company.name !== "Name to be decided";
  const ending =
    company.nameEnding &&
    (ENTITY_ENDINGS[company.entityType] as readonly string[]).includes(
      company.nameEnding,
    )
      ? ` ${company.nameEnding}`
      : "";
  const raw = order.payments[0]?.rawEvent as { method?: string } | null;
  const methodLabel = (raw?.method ?? "Card") as keyof typeof METHODS;
  const isOne = order.tags.includes(TAG_PLAN_ONE);
  const planLabel = isOne
    ? `Juris One · ${order.tags.includes("billing:once") ? "Pay once" : "Monthly"}`
    : "Start";
  const ra = isOne
    ? "included"
    : (await registeredAgentStatus(company.id)) === "paid"
      ? "paid"
      : "missing";

  return (
    <main className="jpo" data-page="start-success" id="app">
      <Success
        email={order.user.email}
        first={(order.user.name ?? "").split(/\s+/)[0] ?? ""}
        justPaid={paid === "1"}
        raPriceCents={
          (await loadPricingCatalog()).registeredAgent.yearlyPerStateCents
        }
        order={{
          id: order.id,
          ref: orderRef(order.id),
          planLabel,
          company: decided ? `${company.name}${ending}` : "Name to be decided",
          stateLabel,
          entityLabel,
          amountCents: Math.round(Number(order.totalUsd.toString()) * 100),
          methodLabel: METHODS[methodLabel] ? methodLabel : "Card",
          method: METHODS[methodLabel] ?? "card",
        }}
        ra={ra}
      />
    </main>
  );
}
