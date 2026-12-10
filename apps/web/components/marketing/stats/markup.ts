/**
 * Home "Juris in numbers" stat cards: border-trace front, icon back, 3D flip in.
 * Source of truth: docs/design/final/Stats_Section_FINAL_BorderTrace_Flip.html.
 * The server HTML carries the final numbers (SEO, no-JS, reduced motion);
 * StatsFlipEnhancer.tsx resets them to 0 and counts up when the cards scroll in.
 */

export const STATS_MARKER = "<!--stats-flip-->";
/** About Us page: the same cards, three of them (7+ years, 100+, 4.5). */
export const STATS_ABOUT_MARKER = "<!--stats-flip-about-->";

/** 24x24 line icons (stroke only), used on the blue back face instead of emoji. */
const ICONS = {
  building: [
    "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16",
    "M16 9h2a2 2 0 0 1 2 2v10",
    "M2 21h20",
    "M8 7h1M11 7h1M8 11h1M11 11h1M8 15h1M11 15h1",
  ],
  calendar: [
    "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
    "M16 2v4M8 2v4M3 10h18",
    "M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01",
  ],
  star: [
    "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z",
  ],
  map: ["M9 3 3 5.5v15.5l6-2.5 6 2.5 6-2.5V3l-6 2.5z", "M9 3v15.5M15 5.5V21"],
} as const;

// TODO(content): numbers to be confirmed by Vansh/Ritu before launch (Google rating must match the real Google profile).
export const STATS = [
  {
    to: 100,
    dec: 0,
    suffix: "+",
    label: "US companies formed for our clients",
    icon: ICONS.building,
    backTitle: "Companies formed",
    backText: "LLCs and C-Corps set up for founders worldwide",
  },
  {
    to: 7,
    dec: 0,
    suffix: "+ years",
    label: "of Juris Consultants India in corporate & secretarial work",
    icon: ICONS.calendar,
    backTitle: "Years of experience",
    backText: "Corporate & secretarial expertise",
  },
  {
    to: 4.5,
    dec: 1,
    suffix: "★",
    label: "average rating on Google",
    icon: ICONS.star,
    backTitle: "Google rating",
    backText: "What our clients say about us",
  },
  {
    to: 9,
    dec: 0,
    suffix: "",
    label: "US states we form in, incl. Delaware, Wyoming & Texas",
    icon: ICONS.map,
    backTitle: "States covered",
    backText: "Delaware, Wyoming, Texas and more",
  },
] as const;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const svgIcon = (paths: readonly string[]) =>
  `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;

export function statsMarkup(variant: "home" | "about" = "home"): string {
  const list =
    variant === "about" ? [STATS[1], STATS[0], STATS[2]] : [...STATS];
  const cards = list
    .map((s) => {
      const suf = s.suffix
        ? `<span class="js-suf">${esc(s.suffix)}</span>`
        : "";
      return (
        `<div class="js-st"><div class="js-inner">` +
        `<div class="js-face js-front"><div class="js-num"><span class="js-n" data-to="${s.to}" data-dec="${s.dec}">${s.to.toFixed(s.dec)}</span>${suf}</div><div class="js-lbl">${esc(s.label)}</div></div>` +
        `<div class="js-face js-back" aria-hidden="true"><div class="js-ic">${svgIcon(s.icon)}</div><b>${esc(s.backTitle)}</b><small>${esc(s.backText)}</small></div>` +
        `</div></div>`
      );
    })
    .join("");
  return `<div class="js-stats${variant === "about" ? " js-three" : ""}" id="jsStats" aria-label="Juris Consultants USA in numbers">${cards}</div>`;
}
