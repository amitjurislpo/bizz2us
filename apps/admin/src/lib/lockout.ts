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

/** The text shown to a real admin after a wrong try or while blocked. */
export function lockMessage(state: LockState, now: Date): string {
  if (isBlocked(state, now) && state.lockedUntil) {
    const wait = waitLabel(state.lockedUntil.getTime() - now.getTime());
    return `Wrong details were entered. Sign-in is blocked for another ${wait}.`;
  }
  const next = waitLabel(blockMillisForFailures(state.failures + 1));
  return `Wrong details. The next wrong try blocks sign-in for ${next}.`;
}
