"use server";

import { waitLabel } from "@juris/core";
import { signIn } from "../../../auth";
import { blockedMillis } from "../../../src/lib/rate-limit";
import { safeNext } from "../../../src/lib/safe-next";

export type VerifyResult = { ok: true } | { ok: false; error: string };

export async function verifyCode(
  email: string,
  code: string,
): Promise<VerifyResult> {
  try {
    await signIn("email-otp", { email, code, redirect: false });
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "That code is not valid or has expired. Request a new one.",
    };
  }
}

export async function passwordSignIn(
  email: string,
  password: string,
): Promise<VerifyResult> {
  try {
    await signIn("password", { email, password, redirect: false });
    return { ok: true };
  } catch {
    const wait = await blockedMillis(`password:${email.trim().toLowerCase()}`);
    return {
      ok: false,
      error: wait
        ? `That email and password did not work. Password sign-in is paused for ${waitLabel(wait)}; you can use an emailed code instead.`
        : "That email and password did not work. Check them, or use an emailed code instead.",
    };
  }
}

export async function googleSignIn(formData: FormData) {
  await signIn("google", {
    redirectTo: safeNext(String(formData.get("next") ?? "")),
  });
}
