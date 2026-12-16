import {
  ConsoleEmailAdapter,
  generateOtp,
  isDefaultOtpEnabled,
  ResendEmailAdapter,
} from "@juris/core";
import { prisma } from "@juris/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashEmailOtp } from "../../../../src/lib/otp";
import { withinLimit } from "../../../../src/lib/rate-limit";
import { clientIp } from "../../../../src/lib/rate-limit-rules";

const requestSchema = z.object({
  email: z
    .string()
    .email()
    .transform((email) => email.trim().toLowerCase()),
});

const codeLifetimeMs = 10 * 60 * 1000;
const resendCooldownMs = 30 * 1000;
/** Code requests allowed from one address, so it cannot be used to mail many people. */
const ipMax = 60;
const ipWindowMs = 10 * 60 * 1000;

export async function POST(request: Request) {
  const ip = clientIp(request.headers, Boolean(process.env.VERCEL));
  if (!(await withinLimit(`otp-ip:${ip}`, ipMax, ipWindowMs))) {
    return NextResponse.json(
      { error: "Too many code requests. Try again in a few minutes." },
      { status: 429 },
    );
  }

  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const email = parsed.data.email;
  const now = new Date();
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { role: true, status: true },
  });
  if (
    existingUser &&
    (existingUser.role !== "CUSTOMER" || existingUser.status !== "ACTIVE")
  ) {
    return NextResponse.json(
      {
        message:
          "If the address can receive a sign-in code, one has been sent.",
      },
      { status: 202 },
    );
  }

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret)
    throw new Error("AUTH_SECRET is required to issue email sign-in codes");

  const code = generateOtp();
  const token = hashEmailOtp(email, code, authSecret);
  // The lock makes parallel requests take turns, so the resend cooldown cannot be skipped.
  const issued = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${email}`}))`;
    const recentToken = await tx.verificationToken.findFirst({
      where: {
        identifier: email,
        expires: { gt: now },
        createdAt: { gt: new Date(Date.now() - resendCooldownMs) },
      },
      select: { identifier: true },
    });
    if (recentToken) return false;
    await tx.verificationToken.deleteMany({ where: { identifier: email } });
    await tx.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires: new Date(now.getTime() + codeLifetimeMs),
      },
    });
    return true;
  });
  if (!issued) {
    return NextResponse.json(
      {
        message:
          "If the address can receive a sign-in code, one has been sent.",
      },
      { status: 202 },
    );
  }

  const message = {
    to: email,
    subject: "Your Bizz2US sign-in code",
    text: `Your sign-in code is ${code}. It expires in 10 minutes.`,
  };
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  const emailAdapter =
    apiKey && from
      ? new ResendEmailAdapter({ apiKey, from })
      : process.env.NODE_ENV === "development"
        ? new ConsoleEmailAdapter()
        : null;

  try {
    if (!emailAdapter) {
      throw new Error(
        "RESEND_API_KEY and AUTH_EMAIL_FROM are required to send sign-in codes",
      );
    }
    await emailAdapter.send(message);
  } catch (error) {
    if (!isDefaultOtpEnabled()) throw error;
    console.warn(
      "Sign-in code email failed; the default code still works.",
      error,
    );
  }

  return NextResponse.json(
    {
      message: "If the address can receive a sign-in code, one has been sent.",
    },
    { status: 202 },
  );
}
