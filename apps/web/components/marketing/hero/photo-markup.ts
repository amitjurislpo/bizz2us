/**
 * Server markup of the home hero "real New York photo" (Brooklyn Bridge at night).
 * Copied from docs/design/final/Hero_Real_Photo_Brooklyn_Night.html. Every overlay
 * (windows, decks, beacon, water) uses the photo's own 1200 x 800 coordinates, so it
 * sits inside the same SVG as the photo. Cars and chips are added by HeroPhoto.tsx.
 */

export const HERO_PHOTO_MARKER = "<!--hero-photo-->";

// TODO(licence): placeholder photo for approval. It must be licensed for commercial
// use before going live. If it is replaced, re-measure the twinkle, deck, beacon and
// water coordinates below for the new photo.
export const HERO_PHOTO_SRC = "/hero/brooklyn-night.jpg";

/** Lit windows in the photo: cx, cy, r, fill, animation delay (s), duration (s). */
const TWINKLES: readonly (readonly [
  number,
  number,
  number,
  string,
  number,
  number,
])[] = [
  [856, 364, 2, "#FFF7D6", 0.0, 3.0],
  [844, 362, 1.4, "#FDE68A", 0.37, 3.7],
  [876, 352, 1.4, "#E0F2FE", 0.74, 4.4],
  [930, 376, 2, "#FFF7D6", 1.11, 5.1],
  [868, 172, 1.4, "#FDE68A", 1.48, 5.8],
  [858, 192, 1.4, "#E0F2FE", 1.85, 3.0],
  [885, 373, 2, "#FFF7D6", 2.22, 3.7],
  [869, 381, 1.4, "#FDE68A", 2.59, 4.4],
  [696, 364, 1.4, "#E0F2FE", 2.96, 5.1],
  [867, 133, 2, "#FFF7D6", 3.33, 5.8],
  [855, 237, 1.4, "#FDE68A", 3.7, 3.0],
  [848, 279, 1.4, "#E0F2FE", 4.07, 3.7],
  [887, 247, 2, "#FFF7D6", 4.44, 4.4],
  [866, 358, 1.4, "#FDE68A", 4.81, 5.1],
  [883, 356, 1.4, "#E0F2FE", 0.18, 5.8],
  [853, 224, 2, "#FFF7D6", 0.55, 3.0],
  [848, 322, 1.4, "#FDE68A", 0.92, 3.7],
  [882, 236, 1.4, "#E0F2FE", 1.29, 4.4],
  [861, 327, 2, "#FFF7D6", 1.66, 5.1],
  [848, 294, 1.4, "#FDE68A", 2.03, 5.8],
  [861, 274, 1.4, "#E0F2FE", 2.4, 3.0],
  [864, 315, 2, "#FFF7D6", 2.77, 3.7],
  [5, 389, 1.4, "#FDE68A", 3.14, 4.4],
  [695, 445, 1.4, "#E0F2FE", 3.51, 5.1],
  [413, 269, 2, "#FFF7D6", 3.88, 5.8],
  [846, 350, 1.4, "#FDE68A", 4.25, 3.0],
  [853, 356, 1.4, "#E0F2FE", 4.62, 3.7],
  [856, 255, 2, "#FFF7D6", 4.99, 4.4],
  [861, 340, 1.4, "#FDE68A", 0.36, 5.1],
  [848, 250, 1.4, "#E0F2FE", 0.73, 5.8],
  [16, 453, 2, "#FFF7D6", 1.1, 3.0],
  [854, 267, 1.4, "#FDE68A", 1.47, 3.7],
  [505, 329, 1.4, "#E0F2FE", 1.84, 4.4],
  [879, 274, 2, "#FFF7D6", 2.21, 5.1],
  [949, 327, 1.4, "#FDE68A", 2.58, 5.8],
  [885, 309, 1.4, "#E0F2FE", 2.95, 3.0],
  [625, 351, 2, "#FFF7D6", 3.32, 3.7],
  [874, 321, 1.4, "#FDE68A", 3.69, 4.4],
  [539, 425, 1.4, "#E0F2FE", 4.06, 5.1],
  [867, 116, 2, "#FFF7D6", 4.43, 5.8],
  [565, 333, 1.4, "#FDE68A", 4.8, 3.0],
  [66, 329, 1.4, "#E0F2FE", 0.17, 3.7],
  [943, 421, 2, "#FFF7D6", 0.54, 4.4],
  [869, 239, 1.4, "#FDE68A", 0.91, 5.1],
  [881, 289, 1.4, "#E0F2FE", 1.28, 5.8],
  [871, 336, 2, "#FFF7D6", 1.65, 3.0],
  [860, 299, 1.4, "#FDE68A", 2.02, 3.7],
  [889, 346, 1.4, "#E0F2FE", 2.39, 4.4],
  [886, 327, 2, "#FFF7D6", 2.76, 5.1],
  [870, 397, 1.4, "#FDE68A", 3.13, 5.8],
  [23, 389, 1.4, "#E0F2FE", 3.5, 3.0],
  [163, 431, 2, "#FFF7D6", 3.87, 3.7],
  [878, 362, 1.4, "#FDE68A", 4.24, 4.4],
  [28, 352, 1.4, "#E0F2FE", 4.61, 5.1],
  [873, 279, 2, "#FFF7D6", 4.98, 5.8],
  [877, 192, 1.4, "#FDE68A", 0.35, 3.0],
  [169, 426, 1.4, "#E0F2FE", 0.72, 3.7],
  [718, 419, 2, "#FFF7D6", 1.09, 4.4],
  [81, 422, 1.4, "#FDE68A", 1.46, 5.1],
  [843, 375, 1.4, "#E0F2FE", 1.83, 5.8],
  [139, 428, 2, "#FFF7D6", 2.2, 3.0],
  [48, 368, 1.4, "#FDE68A", 2.57, 3.7],
  [845, 231, 1.4, "#E0F2FE", 2.94, 4.4],
  [765, 311, 2, "#FFF7D6", 3.31, 5.1],
  [746, 416, 1.4, "#FDE68A", 3.68, 5.8],
  [872, 223, 1.4, "#E0F2FE", 4.05, 3.0],
  [42, 395, 2, "#FFF7D6", 4.42, 3.7],
  [865, 263, 1.4, "#FDE68A", 4.79, 4.4],
  [846, 197, 1.4, "#E0F2FE", 0.16, 5.1],
  [886, 265, 2, "#FFF7D6", 0.53, 5.8],
  [865, 370, 1.4, "#FDE68A", 0.9, 3.0],
  [747, 328, 1.4, "#E0F2FE", 1.27, 3.7],
  [844, 338, 2, "#FFF7D6", 1.64, 4.4],
  [884, 224, 1.4, "#FDE68A", 2.01, 5.1],
  [881, 252, 1.4, "#E0F2FE", 2.38, 5.8],
  [179, 412, 2, "#FFF7D6", 2.75, 3.0],
  [768, 428, 1.4, "#FDE68A", 3.12, 3.7],
  [766, 416, 1.4, "#E0F2FE", 3.49, 4.4],
  [851, 381, 2, "#FFF7D6", 3.86, 5.1],
  [493, 274, 1.4, "#FDE68A", 4.23, 5.8],
  [760, 449, 1.4, "#E0F2FE", 4.6, 3.0],
  [867, 251, 2, "#FFF7D6", 4.97, 3.7],
  [57, 423, 1.4, "#FDE68A", 0.34, 4.4],
  [875, 232, 1.4, "#E0F2FE", 0.71, 5.1],
  [52, 389, 2, "#FFF7D6", 1.08, 5.8],
  [671, 430, 1.4, "#FDE68A", 1.45, 3.0],
  [413, 410, 1.4, "#E0F2FE", 1.82, 3.7],
  [192, 412, 2, "#FFF7D6", 2.19, 4.4],
  [92, 427, 1.4, "#FDE68A", 2.56, 5.1],
  [852, 330, 1.4, "#E0F2FE", 2.93, 5.8],
];

/** Bridge deck paths in photo coordinates: traffic both ways, and the chip lane. */
export const DECK_A = "M0 484 C300 470 620 456 1010 476 L1200 490";
export const DECK_B = "M1200 494 L1010 480 C620 460 300 474 0 488";
export const CHIP_DECK = "M600 461 C700 455 840 458 930 468";

const twinkles = () =>
  TWINKLES.map(
    ([cx, cy, r, fill, delay, dur]) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" class="twk" style="animation-delay:${delay.toFixed(2)}s;animation-duration:${dur.toFixed(1)}s"/>`,
  ).join("");

export function heroPhotoMarkup(): string {
  const defs =
    '<defs><filter id="hpGl" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1400" height="1000"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<filter id="hpSoft"><feGaussianBlur stdDeviation="7"/></filter>' +
    '<mask id="hpWaterMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="800"><g filter="url(#hpSoft)" fill="#fff"><rect x="420" y="566" width="470" height="90"/><rect x="1010" y="570" width="200" height="86"/><rect x="-20" y="566" width="215" height="30"/></g></mask>' +
    '<filter id="hpRipple" filterUnits="userSpaceOnUse" x="-300" y="400" width="1800" height="400"><feTurbulence type="fractalNoise" baseFrequency="0.0016 0.045" numOctaves="3" seed="7" x="-300" y="400" width="1800" height="400" result="n"/><feOffset in="n" dx="0" dy="0" result="m"><animate attributeName="dx" dur="16s" values="0;-168;0" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"/><animate attributeName="dy" dur="7s" values="0;7.2;0" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"/></feOffset><feDisplacementMap in="SourceGraphic" in2="m" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<radialGradient id="hpBeacon"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#E0F2FE" stop-opacity=".8"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient></defs>';

  const layers =
    `<image id="hpPhoto" href="${HERO_PHOTO_SRC}" x="0" y="0" width="1200" height="800" preserveAspectRatio="xMidYMid slice"/>` +
    // Water ripple: only the open river is distorted, so towers and shore stay still.
    `<g mask="url(#hpWaterMask)" aria-hidden="true"><image href="${HERO_PHOTO_SRC}" x="0" y="0" width="1200" height="800" preserveAspectRatio="xMidYMid slice" filter="url(#hpRipple)"/></g>` +
    `<path id="hpDeckA" d="${DECK_A}" fill="none"/><path id="hpDeckB" d="${DECK_B}" fill="none"/><g id="hpCars" aria-hidden="true"></g>` +
    `<path id="hpDeck" d="${CHIP_DECK}" fill="none"/><g id="hpChips" aria-hidden="true"></g>` +
    `<g id="hpTw" aria-hidden="true">${twinkles()}</g>` +
    // One World Trade Center spire beacon
    '<g aria-hidden="true"><circle cx="867" cy="97" r="14" fill="url(#hpBeacon)" class="bcn"/><circle cx="867" cy="97" r="2.6" fill="#fff"/></g>';

  return (
    `<div class="photo"><div class="par" id="hpPar"><svg id="hpSvg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Brooklyn Bridge and Lower Manhattan skyline at night">${defs}<g class="kb">${layers}</g></svg></div><div class="tint"></div><div class="shade"></div></div>` +
    '<div class="place" aria-hidden="true"><b>NEW YORK · USA</b><span>Your bridge to a US business, from anywhere</span></div>'
  );
}
