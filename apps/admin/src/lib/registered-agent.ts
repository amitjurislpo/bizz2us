import { prisma } from "@bizz2us/db";

/* Tags written by the website's "Start my business" checkout (apps/web onboarding-server). */
export const TAG_RA_REQUIRED = "ra:required";
export const TAG_RA_ADDON = "ra:addon";

/**
 * Ids of the given orders whose company still needs the registered agent (Start plan, add-on
 * not paid). Filing must not start for these.
 */
export async function ordersMissingAgent(
  orders: readonly {
    id: string;
    tags: readonly string[];
    companyId: string | null;
  }[],
): Promise<Set<string>> {
  const candidates = orders.filter(
    (o) => o.companyId && o.tags.includes(TAG_RA_REQUIRED),
  );
  if (candidates.length === 0) return new Set();
  const covered = await prisma.order.findMany({
    where: {
      companyId: { in: candidates.map((o) => o.companyId as string) },
      status: { not: "DRAFT" },
      tags: { has: TAG_RA_ADDON },
    },
    select: { companyId: true },
  });
  const paid = new Set(covered.map((o) => o.companyId));
  return new Set(
    candidates.filter((o) => !paid.has(o.companyId)).map((o) => o.id),
  );
}

export async function orderMissingAgent(order: {
  id: string;
  tags: readonly string[];
  companyId: string | null;
}): Promise<boolean> {
  return (await ordersMissingAgent([order])).has(order.id);
}
