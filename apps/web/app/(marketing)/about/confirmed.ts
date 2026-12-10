/**
 * About Us text that is still waiting for confirmation (BR "Items to Confirm").
 * It stays OFF the live page until set to true. In generated.ts these parts are
 * wrapped in <!--if:cN-->...<!--/if-->.
 */
export const ABOUT_CONFIRMED: Record<string, boolean> = {
  /** C1: "physical presence in New York" paragraph (Ritu ma'am to confirm) */
  c1: false,
  /** C2: "in-house teams, no outside vendors" paragraph (Ritu ma'am to confirm) */
  c2: false,
  /** C4: closing "Start your business" button (Marketing to confirm) */
  c4: false,
};
