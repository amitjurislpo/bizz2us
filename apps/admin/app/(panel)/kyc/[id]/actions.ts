"use server";

import { canTransition } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { revalidatePath } from "next/cache";
import { writeAudit } from "../../../../src/lib/audit";
import { requirePermission } from "../../../../src/lib/guard";
import {
  approveSchema,
  rejectionEmail,
  rejectSchema,
} from "../../../../src/lib/kyc";
import { sendCustomerEmail } from "../../../../src/lib/kyc-services";

export interface ReviewState {
  error: string | null;
  notice?: string | null;
}

const ALREADY_REVIEWED = "This document has already been reviewed.";

async function docLabel(docType: string): Promise<string> {
  const requirement = await prisma.kycRequirement.findFirst({
    where: { docType },
    select: { label: true },
  });
  return requirement?.label ?? docType;
}

export async function approveKycAction(
  _previous: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const user = await requirePermission("REVIEW_KYC");
  const parsed = approveSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return { error: "Document not found." };

  const { count } = await prisma.kycDocument.updateMany({
    where: { id: parsed.data.id, status: "PENDING" },
    data: {
      status: "APPROVED",
      rejectReason: null,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });
  if (count === 0) return { error: ALREADY_REVIEWED };

  await writeAudit({
    actorId: user.id,
    action: "kyc.approved",
    entity: "KycDocument",
    entityId: parsed.data.id,
  });
  const approved = await prisma.kycDocument.findUnique({
    where: { id: parsed.data.id },
    select: {
      docType: true,
      order: { select: { user: { select: { email: true } } } },
    },
  });
  revalidatePath("/kyc");
  return {
    error: null,
    notice: approved
      ? `${await docLabel(approved.docType)} approved for ${approved.order.user.email}.`
      : "Document approved.",
  };
}

export async function rejectKycAction(
  _previous: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const user = await requirePermission("REVIEW_KYC");
  const parsed = rejectSchema.safeParse({
    id: formData.get("id"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const { id, reason } = parsed.data;

  const document = await prisma.kycDocument.findUnique({
    where: { id },
    select: {
      docType: true,
      order: {
        select: {
          id: true,
          kind: true,
          status: true,
          user: { select: { email: true, name: true } },
        },
      },
    },
  });
  if (!document) return { error: "Document not found." };

  const { count } = await prisma.kycDocument.updateMany({
    where: { id, status: "PENDING" },
    data: {
      status: "REJECTED",
      rejectReason: reason,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });
  if (count === 0) return { error: ALREADY_REVIEWED };

  const { order } = document;
  const allowed = canTransition(order.status, "DETAILS_PENDING", {
    kind: order.kind,
    kycDocuments: [{ status: "REJECTED" }],
  });
  // Only move the order if nobody else changed its status in the meantime.
  const backToDetails =
    allowed &&
    (await prisma.$transaction(async (tx) => {
      const moved = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: { status: "DETAILS_PENDING" },
      });
      if (moved.count !== 1) return false;
      await tx.orderStatusChange.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "DETAILS_PENDING",
          reason,
          actorId: user.id,
        },
      });
      return true;
    }));
  if (backToDetails) {
    await writeAudit({
      actorId: user.id,
      action: "order.status_changed",
      entity: "Order",
      entityId: order.id,
      meta: { from: order.status, to: "DETAILS_PENDING", reason },
    });
  }

  await writeAudit({
    actorId: user.id,
    action: "kyc.rejected",
    entity: "KycDocument",
    entityId: id,
    meta: { orderId: order.id, reason, orderStatusChanged: backToDetails },
  });

  const label = await docLabel(document.docType);
  const emailed = await sendCustomerEmail({
    to: order.user.email,
    template: "kyc_rejected",
    orderId: order.id,
    ...rejectionEmail({
      name: order.user.name,
      docLabel: label,
      orderId: order.id,
      reason,
    }),
  });

  revalidatePath("/kyc");
  revalidatePath(`/orders/${order.id}`);
  return {
    error: null,
    notice: emailed
      ? `${label} rejected. ${order.user.email} was emailed the reason.`
      : `${label} rejected. The email to ${order.user.email} could not be sent.`,
  };
}
