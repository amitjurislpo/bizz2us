import {
  ConsoleEmailAdapter,
  ResendEmailAdapter,
  type EmailAdapter,
} from "@juris/core";

/** The text of the email a new staff member gets. Nothing secret is in it. */
export function buildStaffInvite(input: { name: string; baseUrl: string }): {
  subject: string;
  text: string;
} {
  const base = input.baseUrl.replace(/\/+$/, "");
  return {
    subject: "Your Bizz2US admin account is ready",
    text: [
      `Hi ${input.name},`,
      "",
      "An admin account has been created for you on Bizz2US.",
      "",
      `Login URL: ${base}/login`,
      `Reset password: ${base}/forgot-password`,
      "",
      "First time you have to reset the password, and then try to login with email, password and OTP.",
      "",
      "If you did not expect this email, please ignore it and tell your super admin.",
    ].join("\n"),
  };
}

function emailAdapter(): EmailAdapter {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  if (apiKey && from) return new ResendEmailAdapter({ apiKey, from });
  if (process.env.NODE_ENV === "development") return new ConsoleEmailAdapter();
  throw new Error("RESEND_API_KEY and AUTH_EMAIL_FROM are required");
}

/** Sends the invite. Never throws: the account exists either way. Returns whether it was sent. */
export async function sendStaffInvite(
  to: string,
  name: string,
  baseUrl: string,
): Promise<boolean> {
  try {
    await emailAdapter().send({ to, ...buildStaffInvite({ name, baseUrl }) });
    return true;
  } catch (error) {
    console.warn("Staff invite email failed", error);
    return false;
  }
}
