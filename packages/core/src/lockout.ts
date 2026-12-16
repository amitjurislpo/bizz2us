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
