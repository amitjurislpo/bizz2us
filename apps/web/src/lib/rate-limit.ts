import { blockMillisForFailures, type LockState } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { nextCounter } from "./rate-limit-rules";

/**
 * Counts one try against a key and says whether it is still within the limit. Counters live in
 * the VerificationToken table (identifier "rl:<key>"), so they hold across server instances, and
 * the lock makes parallel requests count one by one.
 */
export async function withinLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  const id = `rl:${key}`;
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
    const current = await tx.verificationToken.findUnique({
      where: { token: id },
      select: { attempts: true, expires: true },
    });
    if (current && current.expires > new Date() && current.attempts >= max) {
      return false;
    }
    const next = nextCounter(current, windowMs, new Date());
    await tx.verificationToken.upsert({
      where: { token: id },
      create: { identifier: id, token: id, ...next },
      update: next,
    });
    return true;
  });
}

export async function resetLimit(key: string): Promise<void> {
  await prisma.verificationToken.deleteMany({
    where: { identifier: `rl:${key}` },
  });
}

/*
 * Password lockout: the same table, with "attempts" holding the wrong tries since the last
 * success and "expires" the end of the current block.
 */

/**
 * Counts a password try as wrong BEFORE it is checked, so parallel guesses get one try between
 * them. Returns false while a block is running. After a correct password call clearFailures.
 */
export async function reserveFailure(key: string): Promise<boolean> {
  const id = `rl:lock:${key}`;
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
    const current = await tx.verificationToken.findUnique({
      where: { token: id },
      select: { attempts: true, expires: true },
    });
    const now = new Date();
    if (current && current.expires > now) return false;
    const attempts = (current?.attempts ?? 0) + 1;
    const expires = new Date(now.getTime() + blockMillisForFailures(attempts));
    await tx.verificationToken.upsert({
      where: { token: id },
      create: { identifier: id, token: id, attempts, expires },
      update: { attempts, expires },
    });
    return true;
  });
}

/** The wrong tries and the block they started, or null when there are none. */
export async function lockState(key: string): Promise<LockState | null> {
  const row = await prisma.verificationToken.findUnique({
    where: { token: `rl:lock:${key}` },
    select: { attempts: true, expires: true },
  });
  return row ? { failures: row.attempts, lockedUntil: row.expires } : null;
}

export async function clearFailures(key: string): Promise<void> {
  await resetLimit(`lock:${key}`);
}
