/** Business types shown crossing the hero bridge. Change names, colours or icons here only. */
export interface HeroBusinessType {
  name: string;
  colour: string;
  /** Inner SVG of a 24x24 line icon. */
  icon: string;
}

export const HERO_BUSINESS_TYPES: readonly HeroBusinessType[] = [
  {
    name: "E-commerce",
    colour: "#22D3EE",
    icon: '<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  },
  {
    name: "Import & Export",
    colour: "#60A5FA",
    icon: '<path d="M3 9h13l-3-3M21 15H8l3 3"/>',
  },
  {
    name: "Staffing & Recruiting",
    colour: "#A78BFA",
    icon: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M17 7v6M14 10h6"/>',
  },
  {
    name: "IT & SaaS",
    colour: "#34D399",
    icon: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="m9 9-2 2 2 2M15 9l2 2-2 2M8 20h8"/>',
  },
  {
    name: "Warehouse & Logistics",
    colour: "#FBBF24",
    icon: '<path d="M3 10 12 4l9 6v10H3z"/><path d="M8 20v-6h8v6M8 17h8"/>',
  },
];

/** Chips that glide across the real bridge in the photo hero, one at a time, in this order. */
export const HERO_PHOTO_CHIPS: readonly { emoji: string; label: string }[] = [
  { emoji: "🛒", label: "E-commerce" },
  { emoji: "💻", label: "SaaS / Tech" },
  { emoji: "📈", label: "Consulting" },
  { emoji: "🎨", label: "Agency" },
  { emoji: "🚢", label: "Import / Export" },
];
