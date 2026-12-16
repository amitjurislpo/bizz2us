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

/**
 * Chips that glide across the bridge in the photo hero, one at a time, in this order. Each icon is a 24x24 line icon (stroke only),
 * drawn in the brand cyan instead of emoji, so it matches the site's own icon style.
 */
export const HERO_PHOTO_CHIPS: readonly {
  icon: readonly string[];
  label: string;
}[] = [
  {
    label: "E-commerce",
    icon: [
      "M3 3h2.2l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.5L21.4 7H6.1",
      "M10 20.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z",
      "M18 20.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z",
    ],
  },
  {
    label: "SaaS / Tech",
    icon: ["M16 18l6-6-6-6", "M8 6l-6 6 6 6", "M14 4l-4 16"],
  },
  {
    label: "Consulting",
    icon: ["M22 7l-8.5 8.5-5-5L2 17", "M16 7h6v6"],
  },
  {
    label: "Agency",
    icon: [
      "M12 19l7-7 3 3-7 7-3-3z",
      "M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z",
      "M2 2l7.6 7.6",
      "M13 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
    ],
  },
  {
    label: "Import / Export",
    icon: [
      "M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1",
      "M19.4 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.9 5.3 2.8 7.8",
      "M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6",
      "M12 10v4",
      "M12 2v3",
    ],
  },
];
