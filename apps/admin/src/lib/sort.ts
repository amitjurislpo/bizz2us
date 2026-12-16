/** Column sorting for the admin tables (?sort=column&dir=asc|desc). */

export type SortDir = "asc" | "desc";

export interface Sort<K extends string = string> {
  key: K;
  dir: SortDir;
  /** False while the table is in its own default order. */
  chosen: boolean;
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Only known columns are accepted; anything else gives the default order. */
export function parseSort<K extends string>(
  params: SearchParams,
  keys: readonly K[],
  fallback: { key: K; dir: SortDir },
): Sort<K> {
  const key = keys.find((value) => value === first(params.sort));
  if (!key) return { ...fallback, chosen: false };
  const dir = first(params.dir) === "desc" ? "desc" : "asc";
  return { key, dir, chosen: true };
}

/** The query values that keep the chosen order on filter and page links. */
export function sortQuery(sort: Sort): { sort: string; dir: string } {
  return sort.chosen
    ? { sort: sort.key, dir: sort.dir }
    : { sort: "", dir: "" };
}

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
