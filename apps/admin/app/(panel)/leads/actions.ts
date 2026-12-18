"use server";

import { prisma } from "@bizz2us/db";
import { revalidatePath } from "next/cache";
import { writeAudit } from "../../../src/lib/audit";
import { requirePermission } from "../../../src/lib/guard";
import { noteSchema } from "../../../src/lib/leads";

/** Records that staff contacted a lead (saved as a note on the lead). */
export async function markContactedAction(
  formData: FormData,
): Promise<{ error: string | null; notice?: string }> {
  const user = await requirePermission("MANAGE_NOTES");
  const parsed = noteSchema.safeParse({
    id: formData.get("id"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { error: "Write a note up to 2000 characters." };
  }

  const lead = await prisma.lead.findUnique({
    where: { id: parsed.data.id },
    select: { id: true },
  });
  if (!lead) return { error: "That lead was not found." };

  const note = await prisma.note.create({
    data: { leadId: lead.id, authorId: user.id, body: parsed.data.body },
  });
  await writeAudit({
    actorId: user.id,
    action: "lead.contacted",
    entity: "Lead",
    entityId: lead.id,
    meta: { noteId: note.id },
  });
  revalidatePath("/leads");
  return {
    error: null,
    notice: "Lead marked as contacted and your note saved.",
  };
}
