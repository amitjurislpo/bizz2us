"use server";

import { prisma } from "@bizz2us/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { writeAudit } from "../../src/lib/audit";
import { consumeAdminOtp, issueAdminOtp } from "../../src/lib/admin-otp";
import {
  clearFailures,
  isEmailLockedOut,
  lockFor,
  lockMessageFor,
  reserveAttempt,
} from "../../src/lib/credentials";
import { lockInfo, lockMessage } from "../../src/lib/lockout";
import { isStrongPassword } from "../../src/lib/password-rules";
import type { FormState } from "../login/actions";

const emailField = z
  .string()
  .email()
  .max(254)
  .transform((email) => email.trim().toLowerCase());

const GENERIC = "If this is an admin email, we sent a code.";

/** Step 1. Always answers the same, so nobody can find out which emails are admins. */
export async function requestResetCodeAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = emailField.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Enter a valid email address." };
  const email = parsed.data;

  if (await isEmailLockedOut(email)) return blocked(email);
  const user = await prisma.user.findUnique({
    where: { email },
    select: { role: true, status: true },
  });
  if (
    user &&
    user.status === "ACTIVE" &&
    (user.role === "SUPER_ADMIN" || user.role === "STAFF")
  ) {
    await issueAdminOtp("reset", email);
  }
  return { error: null, notice: GENERIC };
}

/** The reply while a block is running: nothing is checked. */
async function blocked(email: string): Promise<FormState> {
  return {
    error: (await lockMessageFor(email)) ?? RESET_ERROR,
    lock: await lockFor(email),
  };
}

const resetForm = z.object({
  email: emailField,
  otpCode: z.string().regex(/^\d{6}$/),
  password: z
    .string()
    .max(200)
    .refine(isStrongPassword, "Choose a stronger password."),
  confirm: z.string().max(200),
});

const RESET_ERROR = "That code is wrong or has expired. Request a new one.";

/** Step 2. The code is single-use; a wrong code counts toward a 5-try limit. */
export async function resetPasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = resetForm.safeParse({
    email: formData.get("email"),
    otpCode: formData.get("otpCode"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? RESET_ERROR };
  }
  const { email, otpCode, password, confirm } = parsed.data;
  if (password !== confirm) return { error: "The two passwords differ." };

  const user = await prisma.user.findUnique({ where: { email } });
  const isAdmin =
    user !== null &&
    user.status === "ACTIVE" &&
    (user.role === "SUPER_ADMIN" || user.role === "STAFF");
  if (await isEmailLockedOut(email)) return blocked(email);
  const attempt = await reserveAttempt(email);
  if (!attempt) return blocked(email);
  if (!isAdmin || !(await consumeAdminOtp("reset", email, otpCode))) {
    const now = new Date();
    return {
      error: lockMessage(attempt, now),
      lock: lockInfo(email, attempt, now, true),
    };
  }
  await clearFailures(email);

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(password, 12) },
  });
  await writeAudit({
    actorId: user.id,
    action: "PASSWORD_RESET",
    entity: "User",
    entityId: user.id,
  });
  return {
    error: null,
    notice: "Password changed. You can sign in with the new password.",
  };
}
