import { blockMillisForFailures } from "@bizz2us/core";
import { prisma, type Prisma } from "@bizz2us/db";
import bcrypt from "bcryptjs";
import { consumeAdminOtp, type OtpPurpose } from "./admin-otp";
import { writeAudit } from "./audit";
import {
  isBlocked,
  LOGIN_FAILED,
  LOGIN_SUCCESS,
  lockInfo,
  lockMessage,
  type Lock,
  type LockState,
} from "./lockout";

const ATTEMPT_ENTITY = "LoginAttempt";

/** Current block state for an email (null when it has never failed). */
export async function getLockState(email: string): Promise<LockState | null> {
  const row = await prisma.adminLoginLock.findUnique({ where: { email } });
  return row ? { failures: row.failures, lockedUntil: row.lockedUntil } : null;
}

/** True while the strict block is running. Wrong or right, nothing is accepted then. */
export async function isEmailLockedOut(email: string): Promise<boolean> {
  return isBlocked(await getLockState(email), new Date());
}

/** Makes parallel requests for one admin email take turns. */
function lockEmail(tx: Prisma.TransactionClient, email: string) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`admin-lock:${email}`}))`;
}

/**
 * Counts a try BEFORE it is checked, so parallel requests cannot get more tries than the limit.
 * Returns null while the block is running (nothing is counted then). After a correct answer call
 * clearFailures (full sign-in) or releaseAttempt (one step passed); a wrong one is already counted.
 * Counted for every address typed, so a block does not reveal which accounts exist.
 */
export function reserveAttempt(email: string): Promise<LockState | null> {
  return prisma.$transaction(async (tx) => {
    await lockEmail(tx, email);
    const now = new Date();
    const current = await tx.adminLoginLock.findUnique({ where: { email } });
    if (current && isBlocked(current, now)) return null;
    const failures = (current?.failures ?? 0) + 1;
    const block = blockMillisForFailures(failures);
    const lockedUntil = block > 0 ? new Date(now.getTime() + block) : null;
    await tx.adminLoginLock.upsert({
      where: { email },
      create: { email, failures, lastFailedAt: now, lockedUntil },
      update: { failures, lastFailedAt: now, lockedUntil },
    });
    return { failures, lockedUntil };
  });
}

/** Gives back a reserved try that turned out to be right. */
export async function releaseAttempt(email: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockEmail(tx, email);
    await tx.adminLoginLock.updateMany({
      where: { email, failures: { gt: 0 } },
      data: { failures: { decrement: 1 }, lockedUntil: null },
    });
    await tx.adminLoginLock.deleteMany({ where: { email, failures: 0 } });
  });
}

/** A successful sign-in, or a super admin's unlock, starts the count again from zero. */
export async function clearFailures(email: string): Promise<void> {
  await prisma.adminLoginLock.deleteMany({ where: { email } });
}

/** Message for a blocked email: how long the block lasts, or what the next wrong try costs. */
export async function lockMessageFor(email: string): Promise<string | null> {
  const state = await getLockState(email);
  return state ? lockMessage(state, new Date()) : null;
}

/** The running block for an email, for the countdown on screen. */
export async function lockFor(
  email: string,
  fresh = false,
): Promise<Lock | null> {
  return lockInfo(email, await getLockState(email), new Date(), fresh);
}

export function recordAttempt(
  email: string,
  actorId: string | null,
  succeeded: boolean,
): Promise<void> {
  return writeAudit({
    actorId,
    action: succeeded ? LOGIN_SUCCESS : LOGIN_FAILED,
    entity: ATTEMPT_ENTITY,
    entityId: email,
  });
}

/** Checks only the password. Used before an email code is sent. */
export async function verifyPassword(
  user: { passwordHash: string | null },
  password: string,
): Promise<boolean> {
  if (!user.passwordHash) return false;
  return bcrypt.compare(password, user.passwordHash);
}

/** Checks password and emailed code together so neither result is revealed alone. */
export async function verifySecrets(
  user: { email: string; passwordHash: string | null },
  password: string,
  otpCode: string,
  purpose: OtpPurpose = "login",
): Promise<boolean> {
  const passwordMatches = await verifyPassword(user, password);
  // Always consume the code so a wrong password cannot be used to probe codes for free.
  const codeMatches = await consumeAdminOtp(purpose, user.email, otpCode);
  return passwordMatches && codeMatches;
}
