/** Marker in the generated home page markup where the "Already have a US company?" banner goes. */
export const EC_MARKER = "<!--existing-company-->";

// Illustration only — no real client data.
export const UPDATES = [
  { icon: "🛡️", title: "Annual report filed", service: "Compliance" },
  { icon: "📒", title: "Books reconciled", service: "Bookkeeping" },
  { icon: "🧾", title: "Tax return submitted", service: "Taxes" },
  {
    icon: "📬",
    title: "Registered agent mail scanned",
    service: "Compliance",
  },
] as const;

/** Toasts rendered on the server, so the stack shows without JS (newest first). */
export const INITIAL_TOASTS = 3;
/** Vertical distance between stacked toasts, in px (78 when the feed is narrower than 400px, where titles can wrap). */
export const TOAST_GAP = 64;

/** Position of the k-th toast from the top of the stack. */
export function toastStyle(k: number, gap = TOAST_GAP) {
  return {
    top: k * gap,
    opacity: k > 2 ? 0 : 1 - k * 0.25,
    scale: 1 - k * 0.04,
  };
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TICK =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';

function toastHtml(u: (typeof UPDATES)[number], k: number): string {
  const s = toastStyle(k);
  return (
    `<div class="ec-toast" style="top:${s.top}px;opacity:${s.opacity};transform:scale(${s.scale})">` +
    `<div class="ec-ti">${u.icon}</div>` +
    `<div class="ec-tx"><b>${esc(u.title)}</b><span>${esc(u.service)} · example</span></div>` +
    `<span class="ec-ok">✓</span></div>`
  );
}

/**
 * The banner from docs/design/final/Existing_Company_CTA_Design10_FINAL.html.
 * ExistingCompanyEnhancer animates the toast feed; the button is a plain link.
 */
export function existingCompanyMarkup(href = "/start"): string {
  // The enhancer adds UPDATES in order and prepends each one, so the last added is on top.
  const first = UPDATES.slice(0, INITIAL_TOASTS).reverse();
  const chips = ["Compliance", "Bookkeeping", "Taxes"]
    .map((c) => `<span class="ec-chip">${TICK}${c}</span>`)
    .join("");
  return (
    `<section class="ec-bn" id="ecBanner" aria-labelledby="ecTitle">` +
    `<div class="ec-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-5h6v5"/><path d="M9 11h.01M12 11h.01M15 11h.01"/><path d="M3 21h18"/></svg></div>` +
    `<div class="ec-txt"><span class="ec-pill">FOR EXISTING US COMPANIES</span>` +
    `<h2 id="ecTitle">Already have a <span class="ec-g">US company?</span></h2>` +
    `<p class="ec-sub">Bring it to one dashboard for compliance, bookkeeping and taxes.</p>` +
    `<div class="ec-chips">${chips}</div></div>` +
    `<div class="ec-col"><div class="ec-feed" id="ecFeed" aria-hidden="true">${first.map(toastHtml).join("")}</div>` +
    `<p class="ec-note">Illustrative examples, not real client activity.</p>` +
    `<a class="ec-cta" href="${esc(href)}">Onboard your own business <span class="ec-ar" aria-hidden="true">→</span></a></div>` +
    `</section>`
  );
}
