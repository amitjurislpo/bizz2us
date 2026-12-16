/** Pure rules behind the rate limiter, kept apart from the database so they can be tested. */

export interface Counter {
  attempts: number;
  expires: Date;
}

/** The counter after one more try: a finished window starts again from 1. */
export function nextCounter(
  current: Counter | null,
  windowMs: number,
  now: Date,
): Counter {
  if (!current || current.expires <= now) {
    return { attempts: 1, expires: new Date(now.getTime() + windowMs) };
  }
  return { attempts: current.attempts + 1, expires: current.expires };
}

/**
 * The visitor's address. Vercel sets its own header; a load balancer elsewhere appends the real
 * address to x-forwarded-for, so only the last entry is not chosen by the visitor.
 */
export function clientIp(headers: Headers, onVercel: boolean): string {
  const vercel = onVercel
    ? (headers.get("x-vercel-forwarded-for") ?? headers.get("x-real-ip"))
    : null;
  const forwarded = (vercel ?? headers.get("x-forwarded-for"))
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .pop();
  return forwarded?.slice(0, 64) || "unknown";
}
