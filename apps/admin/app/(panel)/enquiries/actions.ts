"use server";

import { prisma } from "@bizz2us/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "../../../src/lib/audit";
import { requirePermission } from "../../../src/lib/guard";

const input = z.object({
  id: z.string().min(1).max(40),
  status: z.enum(["NEW", "HANDLED"]),
});

/** Marks an enquiry as handled (or back to new). */
export async function setEnquiryStatusAction(
  formData: FormData,
): Promise<{ error: string | null; notice?: string }> {
  const user = await requirePermission("MANAGE_NOTES");
  const parsed = input.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "That enquiry was not found." };
  const { id, status } = parsed.data;

  const found = await prisma.enquiry.findUnique({
    where: { id },
    select: { name: true },
  });
  if (!found) return { error: "That enquiry was not found." };

  await prisma.enquiry.update({
    where: { id },
    data:
      status === "HANDLED"
        ? { status, handledById: user.id, handledAt: new Date() }
        : { status, handledById: null, handledAt: null },
  });
  await writeAudit({
    actorId: user.id,
    action: "ENQUIRY_STATUS",
    entity: "Enquiry",
    entityId: id,
    meta: { status },
  });
  revalidatePath("/enquiries");
  return {
    error: null,
    notice:
      status === "HANDLED"
        ? `Enquiry from ${found.name} marked as handled.`
        : `Enquiry from ${found.name} is back in the new list.`,
  };
}
