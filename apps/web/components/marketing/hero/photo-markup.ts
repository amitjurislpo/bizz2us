/**
 * Server markup of the home hero "New York at night" photo (Brooklyn Bridge + Lower
 * Manhattan). Copied from docs/design/final/Hero_Gemini_Photo_v6_Night.html. Every
 * overlay (windows, decks, beacon, water, glints) uses the photo's own pixel
 * coordinates from photo-data.ts, so it sits inside the same SVG as the photo.
 * Cars and chips are added by HeroPhoto.tsx.
 */

// Image: AI-generated with Google Gemini (text prompt only). Generate final 4K from a paid Gemini account before launch.
import {
  BEACON,
  CHIP_DECK,
  DECK_A,
  DECK_B,
  GLINTS,
  HERO_PHOTO_SRC,
  PHOTO_CLIP,
  PHOTO_H,
  PHOTO_W,
  TWINKLES,
  VIEWBOX_DESKTOP,
  WATER_POLYGONS,
} from "./photo-data";

export { HERO_PHOTO_SRC };
export const HERO_PHOTO_MARKER = "<!--hero-photo-->";

const twinkles = () =>
  TWINKLES.map(
    ([cx, cy, r, fill, delay, dur]) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" class="twk" style="animation-delay:${delay.toFixed(2)}s;animation-duration:${dur.toFixed(1)}s"/>`,
  ).join("");

const glints = () =>
  GLINTS.map(
    ([cx, cy, rx, ry, fill, delay, dur]) =>
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" class="gli" style="animation-delay:${delay.toFixed(2)}s;animation-duration:${dur.toFixed(1)}s"/>`,
  ).join("");

const fade = (id: string, vertical: boolean, solidFirst: boolean) => {
  const [x2, y2] = vertical ? ["0", "1"] : ["1", "0"];
  const solid = '<stop offset="{o}" stop-color="#05070D"/>';
  const clear = '<stop offset="{o}" stop-color="#05070D" stop-opacity="0"/>';
  const [a, b] = solidFirst ? [solid, clear] : [clear, solid];
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${a.replace("{o}", "0")}${b.replace("{o}", "1")}</linearGradient>`;
};

export function heroPhotoMarkup(): string {
  const img = (extra: string) =>
    `<image${extra} href="${HERO_PHOTO_SRC}" clip-path="url(#hpVbClip)" x="0" y="0" width="${PHOTO_W}" height="${PHOTO_H}" preserveAspectRatio="xMidYMid slice"`;

  const defs =
    '<defs><filter id="hpGl" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1608" height="968"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<filter id="hpSoft"><feGaussianBlur stdDeviation="7"/></filter>' +
    `<clipPath id="hpVbClip"><rect x="${PHOTO_CLIP.x}" y="${PHOTO_CLIP.y}" width="${PHOTO_CLIP.w}" height="${PHOTO_CLIP.h}"/></clipPath>` +
    fade("hpFadeT", true, true) +
    fade("hpFadeB", true, false) +
    fade("hpFadeL", false, true) +
    fade("hpFadeR", false, false) +
    `<mask id="hpWaterMask" maskUnits="userSpaceOnUse" x="-20" y="0" width="1240" height="760"><g filter="url(#hpSoft)" fill="#fff">${WATER_POLYGONS.map((p) => `<polygon points="${p}"/>`).join("")}</g></mask>` +
    '<filter id="hpRipple" filterUnits="userSpaceOnUse" x="-300" y="480" width="2000" height="300"><feTurbulence type="fractalNoise" baseFrequency="0.0022 0.06" numOctaves="3" seed="7" x="-300" y="480" width="2000" height="300" result="n"/><feOffset in="n" dx="0" dy="0" result="m"><animate attributeName="dx" dur="11s" values="0;-220;0" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"/><animate attributeName="dy" dur="4.5s" values="0;9;0" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"/></feOffset><feDisplacementMap in="SourceGraphic" in2="m" scale="11" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<radialGradient id="hpBeacon"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#E0F2FE" stop-opacity=".8"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient></defs>';

  // Soft dark edges. Inside .kb so they move with the slow zoom and no hard line shows.
  const edge =
    '<g class="hp-edge" aria-hidden="true"><rect x="-200" y="-400" width="1500" height="401" fill="#05070D"/><rect x="-200" y="0" width="1500" height="170" fill="url(#hpFadeT)"/><rect x="-200" y="590" width="1500" height="147" fill="url(#hpFadeB)"/><rect x="-200" y="736" width="1500" height="400" fill="#05070D"/><rect x="-400" y="-400" width="401" height="1600" fill="#05070D"/><rect x="0" y="-400" width="160" height="1600" fill="url(#hpFadeL)"/><rect x="960" y="-400" width="93" height="1600" fill="url(#hpFadeR)"/><rect x="1052" y="-400" width="400" height="1600" fill="#05070D"/></g>';

  const layers =
    img(' id="hpPhoto"') +
    "/>" +
    // Water ripple: only the open river is distorted, so towers and shore stay still.
    `<g mask="url(#hpWaterMask)" aria-hidden="true">${img("")} filter="url(#hpRipple)"/></g>` +
    `<g id="hpGlints" aria-hidden="true" style="mix-blend-mode:screen">${glints()}</g>` +
    `<path id="hpDeckA" d="${DECK_A}" fill="none"/><path id="hpDeckB" d="${DECK_B}" fill="none"/><g id="hpCars" aria-hidden="true"></g>` +
    `<path id="hpDeck" d="${CHIP_DECK}" fill="none"/><g id="hpChips" aria-hidden="true"></g>` +
    `<g id="hpTw" aria-hidden="true">${twinkles()}</g>` +
    edge +
    // One World Trade Center spire beacon, drawn over the edge fade (as in the reference).
    `<g aria-hidden="true"><circle cx="${BEACON.cx}" cy="${BEACON.cy}" r="14" fill="url(#hpBeacon)" class="bcn"/><circle cx="${BEACON.cx}" cy="${BEACON.cy}" r="2.6" fill="#fff"/></g>`;

  return (
    `<div class="photo"><div class="par" id="hpPar"><svg id="hpSvg" viewBox="${VIEWBOX_DESKTOP.box}" preserveAspectRatio="${VIEWBOX_DESKTOP.par}" role="img" aria-label="Brooklyn Bridge and Lower Manhattan skyline at night">${defs}<g class="kb">${layers}</g></svg></div><div class="tint"></div><div class="shade"></div></div>` +
    '<div class="place" aria-hidden="true"><b>NEW YORK · USA</b><span>Your bridge to a US business, from anywhere</span></div>'
  );
}
