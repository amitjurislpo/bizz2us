/** Ordering for table columns. No React here, so server pages can use it too. */

export type SortDir = "asc" | "desc";

export type SortValue = string | number | Date | null | undefined;

const collator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

/** Orders two values; empty ones always go last, whichever the direction. */
export function compareValues(
  a: SortValue,
  b: SortValue,
  dir: SortDir,
): number {
  const emptyA = a === null || a === undefined || a === "";
  const emptyB = b === null || b === undefined || b === "";
  if (emptyA || emptyB) return Number(emptyA) - Number(emptyB);
  const result =
    typeof a === "string" || typeof b === "string"
      ? collator.compare(String(a), String(b))
      : Number(a) - Number(b);
  return dir === "asc" ? result : -result;
}

/** For values the database cannot order (JSON fields, latest related row). */
export function sortRows<T>(
  rows: readonly T[],
  value: (row: T) => SortValue,
  dir: SortDir,
): T[] {
  return [...rows].sort((a, b) => compareValues(value(a), value(b), dir));
}
