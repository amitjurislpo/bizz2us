"use server";

import { prisma } from "@bizz2us/db";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn } from "../../auth";
import { issueAdminOtp } from "../../src/lib/admin-otp";
import {
  isEmailLockedOut,
  lockFor,
  lockMessageFor,
  recordAttempt,
  releaseAttempt,
  reserveAttempt,
  verifyPassword,
} from "../../src/lib/credentials";
import { lockInfo, lockMessage, type Lock } from "../../src/lib/lockout";

export interface FormState {
  error: string | null;
  notice?: string | null;
  lock?: Lock | null;
}

const LOGIN_ERROR = "Invalid email or password.";

const emailField = z
  .string()
  .email()
  .max(254)
  .transform((email) => email.trim().toLowerCase());

/** Puts what was wrong in front of "First attempt failed." */
function naming(what: string, lock: Lock | null): Lock | null {
  return lock && { ...lock, title: `${what} ${lock.title}` };
}

const BAD_LOGIN = "Invalid email or password.";

/** The reply while a block is running: nothing is checked. */
async function blocked(email: string): Promise<FormState> {
  return {
    error: (await lockMessageFor(email)) ?? LOGIN_ERROR,
    lock: naming(BAD_LOGIN, await lockFor(email)),
  };
}

/** What a reloaded sign-in page asks, so the countdown carries on. */
export async function lockStatusAction(email: string): Promise<Lock | null> {
  const parsed = emailField.safeParse(email);
  return parsed.success ? lockFor(parsed.data) : null;
}

const codeRequestForm = z.object({
  email: emailField,
  password: z.string().min(1).max(200),
});

/** Step 1: check the password, then email a code. The reply never says which part was wrong. */
export async function requestLoginCodeAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = codeRequestForm.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: LOGIN_ERROR };
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  const isAdmin =
    user !== null &&
    user.status === "ACTIVE" &&
    (user.role === "SUPER_ADMIN" || user.role === "STAFF");
  // An unknown address is counted and blocked exactly like a real one.
  if (await isEmailLockedOut(email)) return blocked(email);
  const attempt = await reserveAttempt(email);
  if (!attempt) return blocked(email);
  if (!isAdmin || !(await verifyPassword(user, password))) {
    await recordAttempt(email, null, false);
    const now = new Date();
    return {
      error: lockMessage(attempt, now),
      lock: naming(BAD_LOGIN, lockInfo(email, attempt, now, true)),
    };
  }
  await releaseAttempt(email);
  await issueAdminOtp("login", email);
  return {
    error: null,
    notice: `Code sent to ${email}. Valid for 10 minutes.`,
  };
}

const loginForm = z.object({
  email: emailField,
  password: z.string().min(1).max(200),
  otpCode: z.string().regex(/^\d{6}$/),
});

/** Step 2: password + emailed code. */
export async function loginAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = loginForm.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    otpCode: formData.get("otpCode"),
  });
  if (!parsed.success) return { error: LOGIN_ERROR, notice: null };

  const { email } = parsed.data;
  const alreadyBlocked = await isEmailLockedOut(email);
  try {
    await signIn("admin-credentials", { ...parsed.data, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: (await lockMessageFor(email)) ?? LOGIN_ERROR,
        // Only a try that was really checked is called wrong.
        lock: alreadyBlocked
          ? await lockFor(email)
          : naming("Invalid code.", await lockFor(email, true)),
        notice: null,
      };
    }
    throw error;
  }
  return { error: null };
}
