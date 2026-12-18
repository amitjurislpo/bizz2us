"use server";

import { currentKycStatuses, missingKycTypes } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "../../../../src/lib/audit";
import { formatEin } from "../../../../src/lib/ein";
import { requirePermission } from "../../../../src/lib/guard";
import { sendOrderEmail } from "../../../../src/lib/orders-email";
import {
  buildStatusContext,
  buildStatusEmail,
  includesEin,
  isOrderStatus,
  needsReason,
  orderRef,
  selectableStatuses,
  STATUS_LABELS,
} from "../../../../src/lib/orders-status";
import { requiredKycDocuments } from "../../../../src/lib/orders-kyc";
import {
  orderMissingAgent,
  TAG_RA_ADDON,
} from "../../../../src/lib/registered-agent";

export interface OrderFormState {
  error: string | null;
  done: boolean;
  notice?: string | null;
}

const statusForm = z.object({
  orderId: z.string().min(1).max(40),
  to: z.string().refine(isOrderStatus),
  reason: z.string().trim().max(1000),
});

const noteForm = z.object({
  orderId: z.string().min(1).max(40),
  body: z.string().trim().min(1).max(2000),
});

function refresh(orderId: string): void {
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/");
}

export async function changeStatusAction(
  _previous: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const user = await requirePermission("CHANGE_ORDER_STATUS");
  const parsed = statusForm.safeParse({
    orderId: formData.get("orderId"),
    to: formData.get("to"),
    reason: formData.get("reason") ?? "",
  });
  if (!parsed.success || !isOrderStatus(parsed.data.to)) {
    return { error: "Choose a status.", done: false };
  }
  const { orderId, reason } = parsed.data;
  const to = parsed.data.to;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      kind: true,
      status: true,
      tags: true,
      companyId: true,
      user: { select: { email: true, name: true } },
      detailsSubmittedAt: true,
      kycDocuments: {
        select: { docType: true, status: true, createdAt: true },
      },
      items: { select: { catalogItem: { select: { slug: true } } } },
    },
  });
  if (!order) return { error: "Order not found.", done: false };

  const context = buildStatusContext({
    kind: order.kind,
    detailsSubmitted: order.detailsSubmittedAt !== null,
    kycStatuses: currentKycStatuses(order.kycDocuments),
    einOrdered: includesEin({
      kind: order.kind,
      tags: order.tags,
      itemSlugs: order.items.map((item) => item.catalogItem?.slug),
    }),
    requiredKycMissing:
      missingKycTypes(
        order.kycDocuments,
        (await requiredKycDocuments()).map((item) => item.docType),
      ).length > 0,
    registeredAgentMissing: await orderMissingAgent(order),
    agentAddon: order.tags.includes(TAG_RA_ADDON),
  });
  if (!selectableStatuses(order.status, context).includes(to)) {
    return {
      error: "That status change is not allowed for this order.",
      done: false,
    };
  }
  if (needsReason(order.status, to) && !reason) {
    return {
      error: "Give the customer a reason for sending this back.",
      done: false,
    };
  }

  const updated = await prisma.order.updateMany({
    where: { id: order.id, status: order.status },
    data: { status: to },
  });
  if (updated.count !== 1) {
    return {
      error: "The order changed while you were working. Reload and try again.",
      done: false,
    };
  }

  await prisma.orderStatusChange.create({
    data: {
      orderId: order.id,
      fromStatus: order.status,
      toStatus: to,
      reason: reason || null,
      actorId: user.id,
    },
  });
  await writeAudit({
    actorId: user.id,
    action: "order.status_changed",
    entity: "Order",
    entityId: order.id,
    meta: { from: order.status, to, ...(reason ? { reason } : {}) },
  });
  const emailed = await sendOrderEmail(
    order.id,
    order.user.email,
    buildStatusEmail({
      customerName: order.user.name,
      ref: orderRef(order.id),
      from: order.status,
      to,
      reason: reason || null,
    }),
  );
  refresh(order.id);
  const moved = `Order moved to "${STATUS_LABELS[to]}".`;
  return {
    error: null,
    done: true,
    notice: emailed
      ? `${moved} The customer has been emailed.`
      : `${moved} The email to the customer could not be sent.`,
  };
}

const assignForm = z.object({
  orderId: z.string().min(1).max(40),
  /** Empty string = unassign. */
  assigneeId: z.string().max(40),
});

/** Assigns the order to a staff member (or clears the assignment). */
export async function assignOrderAction(
  _previous: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const user = await requirePermission("CHANGE_ORDER_STATUS");
  const parsed = assignForm.safeParse({
    orderId: formData.get("orderId"),
    assigneeId: formData.get("assigneeId") ?? "",
  });
  if (!parsed.success) return { error: "Choose a person.", done: false };
  const { orderId, assigneeId } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, assignedToId: true },
  });
  if (!order) return { error: "Order not found.", done: false };

  let assignedTo: string | null = null;
  if (assigneeId) {
    const assignee = await prisma.user.findFirst({
      where: {
        id: assigneeId,
        role: { in: ["SUPER_ADMIN", "STAFF"] },
        status: "ACTIVE",
      },
      select: { name: true, email: true },
    });
    if (!assignee)
      return { error: "That person cannot be assigned.", done: false };
    assignedTo = assignee.name ?? assignee.email;
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { assignedToId: assigneeId || null },
  });
  await writeAudit({
    actorId: user.id,
    action: "order.assigned",
    entity: "Order",
    entityId: order.id,
    meta: { from: order.assignedToId, to: assigneeId || null },
  });
  refresh(order.id);
  return {
    error: null,
    done: true,
    notice: assignedTo
      ? `Order assigned to ${assignedTo}.`
      : "Order is no longer assigned to anyone.",
  };
}

export async function addNoteAction(
  _previous: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const user = await requirePermission("MANAGE_NOTES");
  const parsed = noteForm.safeParse({
    orderId: formData.get("orderId"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { error: "Write a note up to 2000 characters.", done: false };
  }
  const { orderId, body } = parsed.data;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true },
  });
  if (!order) return { error: "Order not found.", done: false };

  const note = await prisma.note.create({
    data: { orderId, authorId: user.id, body },
  });
  await writeAudit({
    actorId: user.id,
    action: "order.note_added",
    entity: "Order",
    entityId: orderId,
    meta: { noteId: note.id },
  });
  refresh(orderId);
  return {
    error: null,
    done: true,
    notice: "Note added to this order. The customer cannot see it.",
  };
}

const einForm = z.object({
  orderId: z.string().min(1).max(40),
  /** Empty string = remove a wrongly entered number. */
  ein: z.string().trim().max(20),
});

/** Records the EIN the IRS issued for the order's company. */
export async function saveEinAction(
  _previous: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const user = await requirePermission("CHANGE_ORDER_STATUS");
  const parsed = einForm.safeParse({
    orderId: formData.get("orderId"),
    ein: formData.get("ein") ?? "",
  });
  const ein = parsed.success ? formatEin(parsed.data.ein) : null;
  if (!parsed.success || (parsed.data.ein && !ein)) {
    return { error: "Enter the 9-digit EIN, like 12-3456789.", done: false };
  }
  const { orderId } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, company: { select: { id: true, ein: true } } },
  });
  if (!order?.company || order.status === "DRAFT") {
    return { error: "This order has no company to update.", done: false };
  }

  await prisma.company.update({
    where: { id: order.company.id },
    data: { ein },
  });
  await writeAudit({
    actorId: user.id,
    action: "company.ein_saved",
    entity: "Order",
    entityId: orderId,
    meta: { from: order.company.ein, to: ein },
  });
  refresh(orderId);
  revalidatePath("/customers", "layout");
  return {
    error: null,
    done: true,
    notice: ein
      ? `EIN ${ein} saved. The customer can see it in their profile.`
      : "EIN removed from this company.",
  };
}
