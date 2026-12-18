import { prisma } from "@bizz2us/db";

const PAID_STATUSES = [
  "PAID",
  "DETAILS_PENDING",
  "READY_FOR_REVIEW",
  "FILING_SUBMITTED",
  "APPROVED_BY_STATE",
  "EIN_RECEIVED",
  "COMPLETED",
] as const;

const select = {
  id: true,
  company: {
    select: {
      members: {
        orderBy: { name: "asc" },
        take: 1,
        select: { id: true },
      },
    },
  },
} as const;

/**
 * The order an uploaded KYC document belongs to: the one where this document was last rejected,
 * else the newest company formation, else the newest paid order. Never a registered agent add-on,
 * which is a second order for the same company.
 */
export async function findKycOrder(userId: string, docType: string) {
  const where = {
    userId,
    status: { in: [...PAID_STATUSES] },
    NOT: { tags: { has: "ra:addon" } },
  };
  const last = await prisma.kycDocument.findFirst({
    where: {
      docType: { equals: docType, mode: "insensitive" },
      order: where,
    },
    orderBy: { createdAt: "desc" },
    select: { status: true, orderId: true },
  });
  if (last?.status === "REJECTED") {
    return prisma.order.findUnique({ where: { id: last.orderId }, select });
  }
  const newestFirst = { createdAt: "desc" } as const;
  return (
    (await prisma.order.findFirst({
      where: { ...where, kind: "FORMATION" },
      orderBy: newestFirst,
      select,
    })) ??
    (await prisma.order.findFirst({ where, orderBy: newestFirst, select }))
  );
}
