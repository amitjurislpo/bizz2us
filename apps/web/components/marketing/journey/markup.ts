import {
  BUILDINGS,
  CARD_POS,
  DEST_SHIFT,
  H,
  ROUTE_D,
  SKYLINE_ORIGIN,
  STEPS,
  UX,
  UY,
  VP,
  W,
  skylineWindows,
  starPath,
} from "./geometry";

/** Marker in the generated home page markup where the journey section goes. */
export const JOURNEY_MARKER = "<!--JOURNEY-->";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const n = (v: number) => v.toFixed(1);

// --- 3D isometric building (replaces the LLC container); design #1 in
// docs/design/final/Journey_Traveller_3D_10_Options.html ---
const C30 = Math.cos(Math.PI / 6);
const iso = (x: number, y: number, z: number) =>
  `${((x - y) * C30).toFixed(1)},${((x + y) * 0.5 - z).toFixed(1)}`;
const poly = (pts: [number, number, number][], fill: string, extra = "") =>
  `<polygon points="${pts.map((p) => iso(...p)).join(" ")}" fill="${fill}" ${extra}/>`;
const EDGE =
  'stroke="rgba(255,255,255,.18)" stroke-width=".8" stroke-linejoin="round"';
/** One isometric box: left face, right face, top face (drawn in that order). */
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  top: string,
  left: string,
  right: string,
) =>
  poly(
    [
      [x, y + d, z],
      [x + w, y + d, z],
      [x + w, y + d, z + h],
      [x, y + d, z + h],
    ],
    left,
    EDGE,
  ) +
  poly(
    [
      [x + w, y, z],
      [x + w, y + d, z],
      [x + w, y + d, z + h],
      [x + w, y, z + h],
    ],
    right,
    EDGE,
  ) +
  poly(
    [
      [x, y, z + h],
      [x + w, y, z + h],
      [x + w, y + d, z + h],
      [x, y + d, z + h],
    ],
    top,
    EDGE,
  );

/** Floors: 1 base + 1 per step. */
export const FLOORS = STEPS.length + 1;
const FLOOR_H = 11;

const floor = (f: number) => {
  const z = f * FLOOR_H;
  let s = box(
    -16,
    -16,
    z,
    32,
    32,
    10,
    "url(#jyTTop)",
    "url(#jyTL)",
    "url(#jyTR)",
  );
  for (let w = 0; w < 3; w++) {
    // front-left and front-right windows; class jy-bw lets the enhancer light them
    s += poly(
      [
        [-12 + w * 9, 16, z + 3],
        [-6 + w * 9, 16, z + 3],
        [-6 + w * 9, 16, z + 7],
        [-12 + w * 9, 16, z + 7],
      ],
      "rgba(165,243,252,.35)",
      'class="jy-bw"',
    );
    s += poly(
      [
        [16, -12 + w * 9, z + 3],
        [16, -6 + w * 9, z + 3],
        [16, -6 + w * 9, z + 7],
        [16, -12 + w * 9, z + 7],
      ],
      "rgba(165,243,252,.25)",
      'class="jy-bw jy-bwr"',
    );
  }
  return `<g class="jy-fl" data-f="${f}">${s}</g>`;
};

const building =
  `<ellipse cx="0" cy="26" rx="38" ry="11" fill="rgba(0,0,0,.55)" filter="url(#jyBlur)"/>` +
  Array.from({ length: FLOORS }, (_, f) => floor(f)).join("");

/**
 * Server-rendered journey section: constellation route, 3D building (grows a floor per step), step cards and US skyline.
 * Step text is real text in the page. JourneyEnhancer animates it in the browser.
 */
export function journeyMarkup(): string {
  const skyline = (() => {
    const { x, y } = SKYLINE_ORIGIN;
    let s = `<g id="jySk" transform="translate(${n(x)},${n(y)})"><ellipse id="jySkGlow" cx="140" cy="4" rx="190" ry="18" fill="url(#jyGlow)" opacity=".4"/>`;
    BUILDINGS.forEach(([bx, h, w], bi) => {
      s += `<rect x="${bx}" y="${-h}" width="${w}" height="${h}" fill="#0B1428" stroke="rgba(125,211,252,.35)"/>`;
      if (bi === 3)
        s += `<path d="M${bx + w / 2} ${-h - 34}v34" stroke="#7DD3FC" stroke-width="2"/><circle id="jyBeacon" cx="${bx + w / 2}" cy="${-h - 36}" r="4.5" fill="#F87171" opacity=".25"/>`;
    });
    for (const win of skylineWindows())
      s += `<rect class="jy-win" x="${win.x}" y="${win.y}" width="5" height="6" fill="#1E293B" data-o="${win.order.toFixed(4)}" data-c="${win.color}"/>`;
    return s + "</g>";
  })();

  const stars = VP.map((q, k) => {
    const end = k === VP.length - 1;
    return `<g class="jy-st" data-k="${k}" data-x="${n(q.x)}" data-y="${n(q.y)}" transform="translate(${n(q.x)},${n(q.y)}) scale(.7)" opacity=".3"><circle class="jy-sg" r="28" fill="url(#jyFlare)" opacity="0"/><path d="${starPath(end ? 15 : 11, 2.5)}" fill="#fff"/></g>`;
  }).join("");

  const trail = Array.from(
    { length: 12 },
    (_, k) =>
      `<circle class="jy-tr" data-k="${k}" r="${(3.2 - k * 0.22).toFixed(2)}" fill="#7DD3FC" opacity="${(0.6 - k * 0.045).toFixed(3)}" style="display:none"/>`,
  ).join("");

  const cards = STEPS.map((s, i) => {
    const c = CARD_POS[i] as { x: number; y: number };
    return `<g class="jy-card" data-i="${i}" data-x="${n(c.x)}" data-y="${n(c.y)}" opacity="0" transform="translate(${n(c.x)},${n(c.y + 10)})"><rect width="240" height="96" rx="14" fill="rgba(13,19,36,.88)" stroke="rgba(125,211,252,.35)"/><text x="18" y="28" fill="#22D3EE" font-family="'JetBrains Mono',ui-monospace,monospace" font-size="11" letter-spacing="1.5">${esc(s.label)}</text><text x="18" y="54" fill="#F1F5F9" font-family="Sora,Inter,sans-serif" font-size="17" font-weight="700">${esc(s.title)}</text><text x="18" y="78" fill="#94A3B8" font-family="Inter,sans-serif" font-size="13.5">${esc(s.text)}</text></g>`;
  }).join("");

  const start = VP[0] as { x: number; y: number };
  const container = `<g id="jyCont" opacity="0" transform="translate(${n(start.x)},${n(start.y)})"><circle r="46" fill="url(#jyGlow)"/><g id="jyBody"><g id="jyBld">${building}</g></g></g>`;

  const list = STEPS.map(
    (s) =>
      `<li><i aria-hidden="true"></i><span><small>${esc(s.label)}</small><b>${esc(s.title)}</b></span></li>`,
  ).join("");

  return `<section class="jy" id="jstory" aria-label="Your journey, step by step"><div class="jy-track" id="jyTrack"><div class="jy-stage">
<svg class="jy-svg" id="jySvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs><radialGradient id="jyGlow"><stop offset="0" stop-color="#22D3EE" stop-opacity=".55"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient><radialGradient id="jyFlare"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#67E8F9" stop-opacity=".9"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient><filter id="jyGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><linearGradient id="jyTTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67E8F9"/><stop offset="1" stop-color="#2563EB"/></linearGradient><linearGradient id="jyTL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3A8A"/><stop offset="1" stop-color="#0B1B3F"/></linearGradient><linearGradient id="jyTR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#1E3A8A"/></linearGradient><filter id="jyBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>
<g id="jyDots" aria-hidden="true"></g><g id="jySky" aria-hidden="true"></g>
<path d="${ROUTE_D}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="2" stroke-dasharray="3 9" aria-hidden="true"/>
<path id="jyLive" d="${ROUTE_D}" fill="none" stroke="#7DD3FC" stroke-width="1.8" stroke-linecap="round" filter="url(#jyGl)" aria-hidden="true"/>
<g id="jyExtra" aria-hidden="true">${skyline}${stars}${trail}</g>
<g id="jyCards">${cards}</g>
<g id="jyTrav" aria-hidden="true">${container}</g>
<g id="jyLabels"><text x="${n(UX + 20)}" y="${n(UY - 150 + DEST_SHIFT)}" fill="#F1F5F9" font-family="Sora,Inter,sans-serif" font-size="30" font-weight="800" letter-spacing="2">USA</text><text id="jyDone" x="${n(UX + 20)}" y="${n(UY - 118 + DEST_SHIFT)}" fill="#34D399" font-family="Inter,sans-serif" font-size="15" font-weight="600" opacity="0">✓ Your US company is ready</text></g>
</svg>
<ol class="jy-mlist" id="jyList">${list}</ol>
<div class="jy-day"><small>BUSINESS DAY</small><b id="jyDay">00</b><small>OF ~7 TO FORM</small></div>
<div class="jy-prog" id="jyProg"></div>
</div></div></section>`;
}
