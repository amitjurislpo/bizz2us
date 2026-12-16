import { blockMillisForFailures, waitLabel } from "@juris/core";

export const LOGIN_FAILED = "LOGIN_FAILED";
export const LOGIN_SUCCESS = "LOGIN_SUCCESS";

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

/** What the sign-in screen needs to show a countdown. */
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

/** The same as text, for when there is no countdown. */
export function lockMessage(state: LockState, now: Date): string {
  if (isBlocked(state, now) && state.lockedUntil) {
    const wait = waitLabel(state.lockedUntil.getTime() - now.getTime());
    return `${failedTitle(state.failures)} Try again in ${wait}.`;
  }
  const next = waitLabel(blockMillisForFailures(state.failures + 1));
  return `Wrong details. The next wrong try blocks sign-in for ${next}.`;
}
