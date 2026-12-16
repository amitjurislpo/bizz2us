"use client";

import { TableContainer } from "@juris/ui";
import { useMemo, useState, type ReactNode } from "react";
import { sortRows, type SortDir, type SortValue } from "../lib/sort";

export interface LocalColumn {
  label: string;
  right?: boolean;
}

export interface LocalRow {
  id: string;
  cells: ReactNode[];
  /** One plain value per column, used to search and sort. */
  values: SortValue[];
}

const PAGE = 10;

/**
 * Search, sort and pages for a short table whose rows are all on the page already (a customer's
 * orders, the items of one order). Long lists page in the database instead.
 */
export function LocalTable({
  columns,
  rows,
  searchLabel,
  empty,
  footer,
  tableClass = "ui-table",
}: Readonly<{
  columns: LocalColumn[];
  rows: LocalRow[];
  searchLabel: string;
  empty: string;
  footer?: ReactNode;
  tableClass?: string;
}>) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ index: number; dir: SortDir } | null>(
    null,
  );

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const found = term
      ? rows.filter((row) =>
          row.values.some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(term),
          ),
        )
      : rows;
    return sort
      ? sortRows(found, (row) => row.values[sort.index], sort.dir)
      : found;
  }, [rows, q, sort]);

  if (rows.length === 0) return <p className="muted">{empty}</p>;
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages);

  return (
    <div className="local-table">
      <input
        type="search"
        className="ui-input local-search"
        aria-label={searchLabel}
        placeholder={searchLabel}
        value={q}
        maxLength={100}
        onChange={(event) => {
          setQ(event.target.value);
          setPage(1);
        }}
      />
      <TableContainer>
        <table className={tableClass}>
          <thead>
            <tr>
              {columns.map((column, index) => {
                const active = sort?.index === index;
                const order = sort?.dir === "asc" ? "ascending" : "descending";
                return (
                  <th
                    key={column.label}
                    className={column.right ? "text-right" : undefined}
                    aria-sort={active ? order : "none"}
                  >
                    <button
                      type="button"
                      className="sort-link"
                      onClick={() =>
                        setSort({
                          index,
                          dir: active && sort?.dir === "asc" ? "desc" : "asc",
                        })
                      }
                    >
                      {column.label}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {shown.slice((current - 1) * PAGE, current * PAGE).map((row) => (
              <tr key={row.id}>
                {row.cells.map((cell, index) => (
                  <td
                    key={columns[index]?.label ?? index}
                    data-l={columns[index]?.label}
                    className={columns[index]?.right ? "text-right" : undefined}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
            {footer}
          </tbody>
        </table>
      </TableContainer>
      <nav className="pager" aria-label="Pages">
        <span>
          Page {current} of {pages} ({shown.length}{" "}
          {shown.length === 1 ? "result" : "results"})
        </span>
        <span className="pager-links">
          {current > 1 ? (
            <button type="button" onClick={() => setPage(current - 1)}>
              Previous
            </button>
          ) : null}
          {current < pages ? (
            <button type="button" onClick={() => setPage(current + 1)}>
              Next
            </button>
          ) : null}
        </span>
      </nav>
    </div>
  );
}
