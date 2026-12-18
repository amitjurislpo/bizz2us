/** Column sorting for the admin tables (?sort=column&dir=asc|desc). */

export {
  compareValues,
  sortRows,
  type SortDir,
  type SortValue,
} from "@bizz2us/ui/sort";

import type { SortDir } from "@bizz2us/ui/sort";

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
