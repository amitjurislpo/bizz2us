/* Names of the "Start my business" funnel events (pricing → onboarding → checkout → success). */

export const FUNNEL_EVENTS = [
  "pricing_cta_clicked",
  "onboarding_step_viewed",
  "onboarding_step_completed",
  "account_created",
  "payment_started",
  "payment_succeeded",
  "payment_failed",
  "registered_agent_added",
  "registered_agent_skipped",
] as const;

export type FunnelEventName = (typeof FUNNEL_EVENTS)[number];

export interface FunnelEvent {
  readonly name: FunnelEventName;
  readonly at: string;
  readonly props: Readonly<Record<string, string | number | boolean>>;
}

export function createFunnelEvent(
  name: FunnelEventName,
  props: Readonly<Record<string, string | number | boolean>> = {},
  at = new Date().toISOString(),
): FunnelEvent {
  return { name, at, props };
}
