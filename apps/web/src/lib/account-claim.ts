import { prisma } from "@bizz2us/db";
import { createHash } from "node:crypto";

/**
 * A password account can be created for any address before anyone proves they own it. The first
 * time the owner proves it (emailed code or Google), drop that unproven password.
 */
export async function removeUnprovenPassword(email: string): Promise<void> {
  await prisma.user.updateMany({
    where: { email, emailVerified: null, role: "CUSTOMER" },
    data: { passwordHash: null, emailVerified: new Date() },
  });
}

/** Stored in the session of a password sign-in, so removing the password also ends it. */
export function passwordFingerprint(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}
