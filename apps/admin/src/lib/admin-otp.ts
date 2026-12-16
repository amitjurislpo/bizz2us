import {
  ConsoleEmailAdapter,
  generateOtp,
  isDefaultOtp,
  isDefaultOtpEnabled,
  ResendEmailAdapter,
} from "@juris/core";
import type { EmailAdapter } from "@juris/core";
import { prisma } from "@juris/db";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Why the code was requested. A code for one purpose never works for another. */
export type OtpPurpose = "login" | "reset";

const CODE_LIFETIME_MS = 10 * 60_000;
const RESEND_COOLDOWN_MS = 30_000;
export const MAX_OTP_ATTEMPTS = 5;

const PURPOSE_TEXT: Record<OtpPurpose, string> = {
  login: "sign-in code",
  reset: "password reset code",
};

function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return secret;
}

function identifier(purpose: OtpPurpose, email: string): string {
  return `admin-${purpose}:${email.trim().toLowerCase()}`;
}

export function hashAdminOtp(
  purpose: OtpPurpose,
  email: string,
  code: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(`${identifier(purpose, email)}:${code}`)
    .digest("hex");
}

function emailAdapter(): EmailAdapter {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  if (apiKey && from) return new ResendEmailAdapter({ apiKey, from });
  if (process.env.NODE_ENV === "development") return new ConsoleEmailAdapter();
  throw new Error(
    "RESEND_API_KEY and AUTH_EMAIL_FROM are required to send admin codes",
  );
}

/**
 * Creates a fresh 6-digit code, stores only its hash, and emails the code.
 * Returns false when a code was sent too recently (nothing is sent then).
 */
export async function issueAdminOtp(
  purpose: OtpPurpose,
  email: string,
): Promise<boolean> {
  const id = identifier(purpose, email);
  const code = generateOtp();
  const token = hashAdminOtp(purpose, email, code, authSecret());
  // The lock makes parallel requests take turns, so the resend cooldown cannot be skipped.
  const issued = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
    const recent = await tx.verificationToken.findFirst({
      where: {
        identifier: id,
        createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) },
      },
      select: { identifier: true },
    });
    if (recent) return false;
    await tx.verificationToken.deleteMany({ where: { identifier: id } });
    await tx.verificationToken.create({
      data: {
        identifier: id,
        token,
        expires: new Date(Date.now() + CODE_LIFETIME_MS),
      },
    });
    return true;
  });
  if (!issued) return false;
  try {
    await emailAdapter().send({
      to: email.trim().toLowerCase(),
      subject: `Your Bizz2US admin ${PURPOSE_TEXT[purpose]}`,
      text: `Your ${PURPOSE_TEXT[purpose]} is ${code}. It expires in 10 minutes. If you did not ask for it, ignore this email and tell your super admin.`,
    });
  } catch (error) {
    if (!isDefaultOtpEnabled()) throw error;
    console.warn(
      "Admin code email failed; the default code still works.",
      error,
    );
  }
  return true;
}

/** One-time check: the code is deleted when correct and locked after too many wrong tries. */
export async function consumeAdminOtp(
  purpose: OtpPurpose,
  email: string,
  code: string,
): Promise<boolean> {
  const id = identifier(purpose, email);
  if (isDefaultOtp(code)) {
    await prisma.verificationToken.deleteMany({ where: { identifier: id } });
    return true;
  }
  const row = await prisma.verificationToken.findFirst({
    where: { identifier: id, expires: { gt: new Date() } },
  });
  if (!row) return false;
  // Take one of the tries before comparing, so parallel guesses cannot pass the limit.
  const reserved = await prisma.verificationToken.updateMany({
    where: {
      identifier: id,
      token: row.token,
      attempts: { lt: MAX_OTP_ATTEMPTS },
    },
    data: { attempts: { increment: 1 } },
  });
  if (reserved.count !== 1) return false;

  const expected = Buffer.from(row.token, "hex");
  const given = Buffer.from(
    hashAdminOtp(purpose, email, code, authSecret()),
    "hex",
  );
  const matches =
    expected.length === given.length && timingSafeEqual(expected, given);
  if (!matches) return false;
  const removed = await prisma.verificationToken.deleteMany({
    where: { identifier: id, token: row.token },
  });
  return removed.count === 1;
}
