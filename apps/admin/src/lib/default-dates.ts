import { DEFAULT_RANGE } from "./dashboard";
import { dayInZone } from "./datetime";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Lists with From/To filters open on the last 7 days. Clearing both dates shows everything,
 * marked with `dates=all` so that sort and page links keep it that way. The dashboard's
 * "needs attention" links (`stale`) are left alone: they exist to find old orders.
 */
export function withDefaultDates(
  params: SearchParams,
  timeZone: string,
  now = new Date(),
): SearchParams {
  if (params.stale) return params;
  const { from, to, dates } = params;
  if (from === undefined && to === undefined && dates === undefined) {
    const first = now.getTime() - (DEFAULT_RANGE - 1) * 24 * 60 * 60 * 1000;
    return {
      ...params,
      from: dayInZone(new Date(first), timeZone),
      to: dayInZone(now, timeZone),
    };
  }
  return from || to ? params : { ...params, dates: "all" };
}
