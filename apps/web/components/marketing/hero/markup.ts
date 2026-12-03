/**
 * Server markup of the hero visual "Bridge from the world to the US".
 * Drawing code, sizes and colours are copied from
 * docs/design/final/hero/Hero_FINAL_Bridge_World_to_US.html, then changed on
 * Amit's feedback: larger drawing, 5 buildings, ringed worldwide cluster.
 */
import { HERO_BUSINESS_TYPES, type HeroBusinessType } from "./business-types";

export const HERO_BRIDGE_MARKER = "<!--hero-bridge-->";

/** One full crossing of the deck. */
export const CROSSING_SECONDS = 7;
const DECK_START = 150;
const DECK_LENGTH = 250;
const CHIP_Y = 360;

/** Position (0..1 along the deck) of chip k when nothing is moving. */
const restingShare = (k: number) => (k + 0.5) / HERO_BUSINESS_TYPES.length;

/** Horizontal offset from the resting place, and opacity, of chip k at time t (seconds). */
export function chipFrame(k: number, t: number) {
  const u = (t / CROSSING_SECONDS + k / HERO_BUSINESS_TYPES.length) % 1;
  return {
    dx: (u - restingShare(k)) * DECK_LENGTH,
    opacity: Math.min(1, u * 8, (1 - u) * 8),
  };
}

/** Seeded random: the same picture on every render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const escapeText = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function chip(b: HeroBusinessType, k: number): string {
  const x = DECK_START + restingShare(k) * DECK_LENGTH;
  const w = b.name.length * 6.6 + 30;
  const h = 26;
  const x0 = x - w / 2;
  return `<g class="hb-chip"><rect x="${x0}" y="${CHIP_Y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="rgba(13,19,36,.92)" stroke="${b.colour}" stroke-opacity=".6"/><g transform="translate(${x0 + 9},${CHIP_Y - 7}) scale(${14 / 24})" fill="none" stroke="${b.colour}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${b.icon}</g><text x="${x0 + 27}" y="${CHIP_Y + 4.5}" class="hb-chip-text">${escapeText(b.name)}</text></g>`;
}

function tower(
  rnd: () => number,
  w: number,
  h: number,
  beacon: boolean,
): string {
  let s = `<rect class="hb-body" x="0" y="${-h}" width="${w}" height="${h}" fill="url(#hbGlass)" stroke="rgba(125,211,252,.5)"/>`;
  for (let y = -h + 10; y < -8; y += 13)
    for (let x = 7; x < w - 9; x += 11) {
      const fill = rnd() < 0.2 ? "#FDE68A" : "#67E8F9";
      s += `<rect class="hb-win" x="${x}" y="${y}" width="6" height="7" fill="${fill}" style="animation-delay:${(rnd() * 3).toFixed(2)}s"/>`;
    }
  if (beacon)
    s += `<path d="M${w / 2} ${-h}v-24" stroke="#7DD3FC" stroke-width="2"/><circle class="hb-beacon" cx="${w / 2}" cy="${-h - 26}" r="4" fill="#F87171"/>`;
  return s;
}

const label = (x: number, y: number, text: string) =>
  `<text x="${x}" y="${y}" text-anchor="middle" class="hb-label">${text}</text>`;

export function heroBridgeMarkup(): string {
  const rnd = seeded(20261203);
  let s = `<defs><linearGradient id="hbGlass" x1="0" x2="1"><stop offset="0" stop-color="#0F1E3D"/><stop offset=".5" stop-color="#1B3A6B"/><stop offset="1" stop-color="#0E1B36"/></linearGradient><radialGradient id="hbGlow"><stop offset="0" stop-color="#22D3EE" stop-opacity=".45"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient></defs><ellipse cx="509" cy="430" rx="165" ry="30" fill="url(#hbGlow)"/>`;

  // Worldwide cluster inside a dashed circle with a soft glow
  s += `<circle cx="100" cy="330" r="82" fill="url(#hbGlow)" opacity=".7"/><circle cx="100" cy="330" r="80" fill="none" stroke="rgba(125,211,252,.35)" stroke-width="1.2" stroke-dasharray="2 6"/>`;
  for (let k = 0; k < 100; k++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 71;
    const size = 1.3 + rnd() * 1.4;
    const alpha = 0.35 + rnd() * 0.5;
    s += `<circle cx="${(100 + r * Math.cos(a)).toFixed(2)}" cy="${(330 + r * Math.sin(a)).toFixed(2)}" r="${size.toFixed(2)}" fill="rgba(125,211,252,${alpha.toFixed(2)})"/>`;
  }
  s += label(100, 430, "WORLDWIDE");

  // US skyline: x, height, width
  const towers = [
    [400, 172, 38],
    [444, 250, 46],
    [496, 202, 40],
    [542, 143, 37],
    [585, 105, 33],
  ] as const;
  towers.forEach(([x, h, w], k) => {
    // Each building glows in the colour of one business type (see HeroBridge).
    const glow = HERO_BUSINESS_TYPES[k % HERO_BUSINESS_TYPES.length]?.colour;
    s += `<g class="hb-tower" style="--hb-glow:${glow}" transform="translate(${x},430)">${tower(rnd, w, h, k === 1)}</g>`;
  });
  s += label(509, 456, "USA");

  // Message above the bridge
  s += `<text x="275" y="200" text-anchor="middle" class="hb-brand">JURIS CONSULTANTS USA</text><text x="275" y="224" text-anchor="middle" class="hb-message">Your bridge to a US business, from anywhere</text>`;

  // Suspension bridge: deck, towers, main cable, hangers
  s += `<path d="M150 380 H400" stroke="#7DD3FC" stroke-width="5"/><path d="M200 380V250M350 380V250" stroke="#E0F2FE" stroke-width="5"/><path d="M150 330 Q200 250 200 250 Q275 340 350 250 Q350 250 400 330" fill="none" stroke="#E0F2FE" stroke-width="2"/>`;
  for (let j = 0; j < 12; j++) {
    const x = 205 + j * 12.5;
    const y = 250 + Math.sin(((x - 200) / 150) * Math.PI) * 60;
    s += `<path d="M${x} ${y.toFixed(2)}V378" stroke="rgba(224,242,254,.5)"/>`;
  }

  s += HERO_BUSINESS_TYPES.map(chip).join("");

  return `<svg class="hb-svg" id="hbSvg" viewBox="10 130 612 340" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg><p class="hb-sr">Juris Consultants USA: your bridge to a US business, from anywhere. Founders from any country forming US companies across e-commerce, import-export, staffing, IT and SaaS, and logistics</p>`;
}
