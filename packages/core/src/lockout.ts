/** Escalating block after wrong passwords, shared by admin and customer sign-in. */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** The block after the 1st, 2nd, 3rd, 4th and 5th wrong try; later tries repeat the last one. */
const BLOCKS = [15 * SECOND, MINUTE, 10 * MINUTE, HOUR, 24 * HOUR];

/** How long the given number of wrong tries (since the last success) blocks sign-in. */
export function blockMillisForFailures(failures: number): number {
  if (failures < 1) return 0;
  return BLOCKS[Math.min(failures, BLOCKS.length) - 1] ?? 0;
}

/** A wait in words, rounded up: "15 seconds", "10 minutes", "1 day". */
export function waitLabel(millis: number): string {
  const unit = (count: number, name: string) =>
    `${count} ${name}${count === 1 ? "" : "s"}`;
  const seconds = Math.max(1, Math.ceil(millis / SECOND));
  if (seconds < 60) return unit(seconds, "second");
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return unit(minutes, "minute");
  const hours = Math.ceil(minutes / 60);
  return hours < 24 ? unit(hours, "hour") : "1 day";
}

export interface LockState {
  failures: number;
  lockedUntil: Date | null;
}

export function isBlocked(state: LockState | null, now: Date): boolean {
  return Boolean(
    state?.lockedUntil && state.lockedUntil.getTime() > now.getTime(),
  );
}

const ORDINALS = ["First", "Second", "Third", "Fourth", "Fifth"];

export function failedTitle(failures: number): string {
  const ordinal = ORDINALS[failures - 1];
  return ordinal ? `${ordinal} attempt failed.` : `Attempt ${failures} failed.`;
}

/** What a sign-in screen needs to show a countdown. */
export interface Lock {
  email: string;
  title: string;
  seconds: number;
}

/**
 * The running block, or null. `fresh` is for the reply to the wrong try itself: the countdown then
 * starts at the full block, not at what is left after the password check took its time.
 */
export function lockInfo(
  email: string,
  state: LockState | null,
  now: Date,
  fresh = false,
): Lock | null {
  if (!state?.lockedUntil || !isBlocked(state, now)) return null;
  const millis = fresh
    ? blockMillisForFailures(state.failures)
    : state.lockedUntil.getTime() - now.getTime();
  return {
    email,
    title: failedTitle(state.failures),
    seconds: Math.ceil(millis / 1000),
  };
}
