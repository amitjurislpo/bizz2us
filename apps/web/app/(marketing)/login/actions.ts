"use server";

import { isBlocked, lockInfo, type Lock } from "@bizz2us/core";
import { signIn } from "../../../auth";
import { lockState } from "../../../src/lib/rate-limit";
import { safeNext } from "../../../src/lib/safe-next";

export type VerifyResult =
  { ok: true } | { ok: false; error: string; lock?: Lock | null };

/** Passwords and emailed codes are counted apart: a password block leaves the code open. */
type Way = "password" | "code";

const BAD: Record<Way, string> = {
  password: "Invalid email or password.",
  code: "Invalid code.",
};

export async function verifyCode(
  email: string,
  code: string,
): Promise<VerifyResult> {
  return attempt("code", email, () =>
    signIn("email-otp", { email, code, redirect: false }),
  );
}

export async function passwordSignIn(
  email: string,
  password: string,
): Promise<VerifyResult> {
  return attempt("password", email, () =>
    signIn("password", { email, password, redirect: false }),
  );
}

/** What a reloaded sign-in page asks, so the countdown carries on. */
export async function passwordLockStatus(email: string): Promise<Lock | null> {
  return lockStatus("password", email);
}

export async function codeLockStatus(email: string): Promise<Lock | null> {
  return lockStatus("code", email);
}

/** Runs one sign-in try; a refused one comes back with the block it is under. */
async function attempt(
  way: Way,
  email: string,
  run: () => Promise<unknown>,
): Promise<VerifyResult> {
  const address = email.trim().toLowerCase();
  const key = `${way}:${address}`;
  // While a block runs nothing is checked or counted.
  const alreadyBlocked = isBlocked(await lockState(key), new Date());
  try {
    await run();
    return { ok: true };
  } catch {
    const state = await lockState(key);
    return {
      ok: false,
      error: BAD[way],
      lock: naming(way, lockInfo(address, state, new Date(), !alreadyBlocked)),
    };
  }
}

async function lockStatus(way: Way, email: string): Promise<Lock | null> {
  if (typeof email !== "string" || email.length > 254) return null;
  const address = email.trim().toLowerCase();
  const state = await lockState(`${way}:${address}`);
  return naming(way, lockInfo(address, state, new Date()));
}

/** Puts what was wrong in front of "First attempt failed." */
function naming(way: Way, lock: Lock | null): Lock | null {
  return lock && { ...lock, title: `${BAD[way]} ${lock.title}` };
}

export async function googleSignIn(formData: FormData) {
  await signIn("google", {
    redirectTo: safeNext(String(formData.get("next") ?? "")),
  });
}
