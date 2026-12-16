import Link from "next/link";
import { buildQuery } from "../lib/orders-filters";
import type { Sort } from "../lib/sort";

/** A column heading that sorts the whole list; clicking again reverses it. */
export function SortHeader({
  label,
  column,
  sort,
  basePath,
  values,
  className,
}: Readonly<{
  label: string;
  column: string;
  sort: Sort;
  basePath: string;
  values: Record<string, string>;
  className?: string;
}>) {
  const active = sort.key === column;
  const dir = active && sort.dir === "asc" ? "desc" : "asc";
  const order = sort.dir === "asc" ? "ascending" : "descending";
  return (
    <th className={className} aria-sort={active ? order : "none"}>
      <Link
        className="sort-link"
        href={`${basePath}${buildQuery({ ...values, sort: column, dir }, 1)}`}
        scroll={false}
      >
        {label}
      </Link>
    </th>
  );
}

/** Keeps the chosen order when a filter form is submitted. */
export function SortFields({ sort }: Readonly<{ sort: Sort }>) {
  return sort.chosen ? (
    <>
      <input type="hidden" name="sort" value={sort.key} />
      <input type="hidden" name="dir" value={sort.dir} />
    </>
  ) : null;
}
