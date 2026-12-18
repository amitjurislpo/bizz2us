import { prisma } from "@bizz2us/db";
import { redirect } from "next/navigation";

/** The rest of the portal opens with the first paid order. A draft order is not paid. */
export async function portalUnlocked(userId: string): Promise<boolean> {
  const paid = await prisma.order.count({
    where: { userId, status: { not: "DRAFT" } },
  });
  return paid > 0;
}

/** For pages that stay closed until then: the server sends the customer to the dashboard. */
export async function requireUnlocked(userId: string): Promise<void> {
  if (!(await portalUnlocked(userId))) redirect("/account/dashboard");
}
