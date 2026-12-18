import {
  blockMillisForFailures,
  failedTitle,
  isBlocked,
  waitLabel,
  type LockState,
} from "@bizz2us/core";

export { failedTitle, isBlocked, lockInfo } from "@bizz2us/core";
export type { Lock, LockState } from "@bizz2us/core";

export const LOGIN_FAILED = "LOGIN_FAILED";
export const LOGIN_SUCCESS = "LOGIN_SUCCESS";

/** The same as text, for when there is no countdown. */
export function lockMessage(state: LockState, now: Date): string {
  if (isBlocked(state, now) && state.lockedUntil) {
    const wait = waitLabel(state.lockedUntil.getTime() - now.getTime());
    return `${failedTitle(state.failures)} Try again in ${wait}.`;
  }
  const next = waitLabel(blockMillisForFailures(state.failures + 1));
  return `Wrong details. The next wrong try blocks sign-in for ${next}.`;
}
