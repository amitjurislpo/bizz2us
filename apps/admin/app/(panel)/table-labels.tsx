"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * React marks a node once it has hydrated (or created) it. Changing attributes before that, on a
 * page that is still streaming in, causes a hydration mismatch.
 */
function isHydrated(node: Element): boolean {
  return Object.keys(node).some((key) => key.startsWith("__reactFiber$"));
}

/**
 * Copies each column heading onto its cells so a table can become stacked cards on a phone.
 * Returns false while a table is still waiting for hydration.
 */
function labelTables(root: ParentNode): boolean {
  let done = true;
  root.querySelectorAll<HTMLTableElement>("table.ui-table").forEach((table) => {
    if (!isHydrated(table)) {
      done = false;
      return;
    }
    const heads = Array.from(table.querySelectorAll("thead th")).map(
      (th) => th.textContent?.trim() ?? "",
    );
    if (heads.length === 0) return;
    table.classList.add("stack-sm");
    table.querySelectorAll("tbody tr").forEach((row) => {
      Array.from(row.children).forEach((cell, index) => {
        if (
          cell.tagName === "TD" &&
          !cell.hasAttribute("data-label") &&
          !cell.hasAttribute("colspan")
        ) {
          cell.setAttribute("data-label", heads[index] ?? "");
        }
      });
    });
  });
  return done;
}

/** Wraps the page content and keeps its tables labelled, so they stack nicely on phones. */
export function TableLabels({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    const run = () => {
      window.clearTimeout(timer);
      if (!labelTables(el)) timer = window.setTimeout(run, 100);
    };
    run();
    const observer = new MutationObserver(run);
    observer.observe(el, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [pathname]);
  return <div ref={ref}>{children}</div>;
}
