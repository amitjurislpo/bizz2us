import {
  ConsoleEmailAdapter,
  configuredEmailAdapter,
  type EmailAdapter,
} from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import type { StatusEmail } from "./orders-status";

function emailAdapter(): EmailAdapter {
  const configured = configuredEmailAdapter();
  if (configured) return configured;
  if (process.env.NODE_ENV === "development") return new ConsoleEmailAdapter();
  throw new Error(
    "Email is not set up: set SMTP_* or RESEND_API_KEY, and AUTH_EMAIL_FROM",
  );
}

/**
 * Queues the email in EmailLog, sends it through the EmailAdapter and records
 * the result. Never throws: a failed email must not undo a status change, and
 * the FAILED row shows in the order timeline.
 */
export async function sendOrderEmail(
  orderId: string,
  to: string,
  email: StatusEmail,
): Promise<boolean> {
  const log = await prisma.emailLog.create({
    data: { to, template: email.template, orderId, status: "QUEUED" },
  });
  let status: "SENT" | "FAILED" = "SENT";
  try {
    await emailAdapter().send({
      to,
      subject: email.subject,
      text: email.text,
    });
  } catch {
    status = "FAILED";
  }
  await prisma.emailLog.update({ where: { id: log.id }, data: { status } });
  return status === "SENT";
}
