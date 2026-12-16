import { randomInt, timingSafeEqual } from "node:crypto";

/**
 * TEMPORARY (docs/DECISIONS.md #33): a default code that is accepted in addition to the random
 * emailed code, for every customer and admin account. Anyone who knows it can sign in with just
 * an email address (admin sign-in still needs the password, admin password reset does not).
 * Remove before real customers use the system: delete this value and `isDefaultOtp` calls.
 * `DEFAULT_OTP=off` switches it off without a code change; 6 digits replaces the value.
 */
const DEFAULT_OTP = "999963";

/** A new random 6-digit sign-in code (000000-999999). */
export function generateOtp(): string {
  // Never hand out the default code as a random one: emailed codes are logged in local dev.
  let code: string;
  do code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  while (isDefaultOtp(code));
  return code;
}

function defaultOtp(): string | null {
  const value = process.env.DEFAULT_OTP?.trim() || DEFAULT_OTP;
  return /^\d{6}$/.test(value) ? value : null;
}

/** While true, a failed email must not block sign-in: the default code still works. */
export function isDefaultOtpEnabled(): boolean {
  return defaultOtp() !== null;
}

export function isDefaultOtp(code: string): boolean {
  const expected = defaultOtp();
  if (!expected || !/^\d{6}$/.test(code)) return false;
  return timingSafeEqual(Buffer.from(code), Buffer.from(expected));
}
