import { INDUSTRIES } from "@bizz2us/core";
import { prisma } from "@bizz2us/db";
import { cache } from "react";

/* Website content that admins edit in Settings. Read fresh on each request, so a change shows
   at once. If the database cannot answer, the launch values keep the public pages up. */

/** Text shown when a setting is missing (the approved launch text). */
const HOME_TEXT = {
  badge: "Forming US companies for founders worldwide",
  headline: "Your USA Business. Built Beyond Borders.",
  subline:
    "Incorporation, Post-Incorporation, Bookkeeping and Taxation, Warehousing and Fulfilment all in one place.",
} as const;
type HomeKey = keyof typeof HOME_TEXT;

async function orFallback<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch (error) {
    console.error("[site-content] could not read settings", error);
    return fallback;
  }
}

/** Active business types in admin order ("What are you building?" on /start). */
export const loadBusinessTypes = cache(async (): Promise<string[]> => {
  const rows = await orFallback(
    () =>
      prisma.businessType.findMany({
        where: { active: true },
        orderBy: [{ sort: "asc" }, { label: "asc" }],
        select: { label: true },
      }),
    [],
  );
  return rows.length ? rows.map((row) => row.label) : [...INDUSTRIES];
});

/**
 * Tells whether a state is switched on (admin "States on/off" / "State fees"). With no state rows
 * at all (database not seeded) every state is offered.
 */
export const loadOfferedStates = cache(
  async (): Promise<(code: string) => boolean> => {
    const rows = await orFallback(
      () => prisma.stateFee.findMany({ select: { state: true, active: true } }),
      [],
    );
    if (rows.length === 0) return () => true;
    const on = new Set<string>(
      rows.filter((row) => row.active).map((row) => row.state),
    );
    return (code) => on.has(code);
  },
);

const esc = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The design colours every sentence of the headline after the first one. */
function headlineHtml(value: string): string {
  const split = /^(.*?[.!?])\s+(\S.*)$/s.exec(value);
  return split
    ? `${esc(split[1] ?? "")} <span class="g">${esc(split[2] ?? "")}</span>`
    : esc(value);
}

/** Fills `{{home:badge|headline|subline}}` in the static home page HTML from the Setting rows. */
export async function fillHomeText(html: string): Promise<string> {
  if (!html.includes("{{home:")) return html;
  const rows = await orFallback(
    () =>
      prisma.setting.findMany({
        where: { key: { in: Object.keys(HOME_TEXT).map((k) => `home.${k}`) } },
      }),
    [],
  );
  const stored = new Map(rows.map((row) => [row.key, row.value]));
  return html.replace(
    /\{\{home:(badge|headline|subline)\}\}/g,
    (_, key: HomeKey) => {
      const value = stored.get(`home.${key}`);
      const text =
        typeof value === "string" && value.trim() ? value : HOME_TEXT[key];
      return key === "headline" ? headlineHtml(text) : esc(text);
    },
  );
}
