/**
 * Journey section geometry (home page): constellation route, milestone cards and the US skyline.
 * Ported from docs/design/final/journey/Juris_USA_Journey_Section_FINAL.html. Everything here is
 * plain math with a fixed random seed, so the server and the browser produce the same drawing.
 */

export const W = 1600;
export const H = 900;

/* Coarse hand-drawn continents [lat, lon]: the same land mask the old story section used. */
// prettier-ignore
const LAND: [number, number][][] = [
  [[66,-168],[71,-156],[70,-141],[69,-133],[70,-128],[68,-115],[68,-100],[69,-94],[67,-87],[69,-81],[64,-87],[62,-78],[60,-77],[60,-70],[58,-64],[55,-60],[52,-56],[47,-53],[45,-61],[44,-66],[41,-70],[35,-76],[31,-81],[25,-80],[27,-82],[30,-84],[29,-89],[29,-94],[26,-97],[21,-97],[18,-95],[21,-87],[18,-88],[15,-83],[11,-83],[9,-79],[8,-77],[8,-82],[13,-88],[16,-95],[20,-105],[23,-110],[31,-114],[32,-117],[34,-120],[38,-123],[42,-124],[48,-125],[54,-130],[58,-137],[60,-146],[59,-153],[57,-158],[55,-163],[60,-165],[64,-166]],
  [[60,-44],[65,-40],[70,-22],[76,-19],[82,-25],[83,-40],[82,-60],[78,-72],[76,-68],[70,-54],[65,-52]],
  [[70,-120],[74,-125],[77,-118],[80,-100],[83,-75],[80,-65],[76,-78],[73,-80],[70,-85],[72,-95]],
  [[12,-72],[11,-64],[10,-62],[8,-60],[5,-52],[2,-50],[-1,-48],[-3,-40],[-5,-35],[-8,-35],[-13,-38],[-18,-39],[-23,-42],[-25,-48],[-29,-49],[-33,-52],[-35,-55],[-37,-57],[-39,-62],[-42,-63],[-46,-67],[-50,-68],[-53,-69],[-55,-67],[-55,-71],[-52,-75],[-46,-75],[-40,-74],[-33,-72],[-27,-71],[-18,-70],[-14,-76],[-6,-81],[-2,-80],[1,-79],[4,-77],[8,-77],[9,-76],[11,-75]],
  [[37,-9],[43,-9],[43,-2],[47,-2],[48,-5],[50,1],[53,5],[54,9],[57,8],[58,6],[62,5],[66,13],[70,19],[71,26],[70,30],[69,40],[67,44],[68,55],[69,67],[73,70],[72,80],[76,95],[77,105],[74,112],[73,128],[72,140],[71,150],[70,160],[69,170],[69,180],[65,180],[62,177],[60,170],[60,163],[57,162],[51,157],[57,156],[59,155],[59,143],[54,137],[50,140],[46,138],[42,132],[40,129],[35,129],[37,126],[39,125],[40,122],[38,118],[35,120],[31,122],[27,120],[23,117],[22,113],[21,109],[18,106],[16,108],[11,109],[9,105],[10,104],[13,100],[7,100],[2,103],[1,104],[4,100],[8,98],[16,97],[16,94],[22,91],[22,88],[20,86],[16,81],[13,80],[8,77],[10,76],[15,74],[21,72],[23,68],[25,62],[25,57],[27,56],[30,49],[29,48],[24,54],[22,60],[17,55],[13,45],[15,43],[20,40],[28,34],[30,33],[31,32],[33,35],[36,36],[37,30],[36,28],[39,26],[41,29],[41,28],[40,26],[38,24],[36,22],[39,20],[42,19],[45,13],[40,18],[38,16],[41,13],[44,9],[43,6],[43,3],[41,1],[38,0],[36,-5]],
  [[50,-5],[51,1],[53,0],[55,-2],[58,-3],[58,-5],[55,-6],[52,-5]],
  [[52,-10],[54,-10],[55,-7],[54,-6],[52,-6]],
  [[64,-22],[66,-23],[66,-15],[64,-14]],
  [[31,-10],[35,-6],[37,10],[33,11],[32,20],[31,25],[31,32],[30,33],[22,37],[15,39],[12,43],[11,51],[2,46],[-4,40],[-10,40],[-15,41],[-20,35],[-25,35],[-30,31],[-34,26],[-35,20],[-32,18],[-28,16],[-22,14],[-17,12],[-12,14],[-6,12],[-1,9],[4,9],[4,6],[6,2],[5,-5],[4,-8],[7,-13],[11,-15],[15,-17],[21,-17],[26,-14],[28,-12]],
  [[-12,49],[-16,50],[-25,47],[-25,44],[-16,44]],
  [[6,80],[9,80],[8,82],[6,81.5]],
  [[5,95],[0,99],[-6,105],[-3,106],[2,101],[5,98]],
  [[7,117],[1,119],[-4,116],[-3,110],[1,109],[4,114]],
  [[-6,105],[-8,114],[-8,111],[-6,106]],
  [[1,125],[-5,123],[-5,119],[0,120]],
  [[-1,131],[-3,141],[-8,148],[-10,150],[-8,143],[-9,140],[-5,135],[-4,132]],
  [[18,121],[14,124],[7,126],[6,122],[10,119],[14,120]],
  [[31,130],[34,131],[35,136],[36,140],[41,140],[41,142],[38,141],[35,140],[34,136],[33,132]],
  [[42,140],[45,142],[43,145],[42,143]],
  [[25,121],[22,120.5],[23,120]],
  [[-11,142],[-17,141],[-12,136],[-12,131],[-15,129],[-14,126],[-18,122],[-21,116],[-22,114],[-26,113],[-32,115],[-35,117],[-34,123],[-32,127],[-32,133],[-35,136],[-35,139],[-38,140],[-39,146],[-37,150],[-33,152],[-28,153],[-24,152],[-19,147],[-15,145]],
  [[-41,145],[-41,148],[-43,147],[-43,146]],
  [[-35,173],[-37,176],[-41,176],[-41,174],[-46,170],[-46,167],[-43,170],[-40,172]],
  [[23,-84],[23,-80],[20,-74],[20,-77],[22,-80]],
  [[20,-74],[20,-69],[18,-68],[18,-74]],
];
// prettier-ignore
const WATER: [number, number][][] = [
  [[60,-94],[55,-88],[52,-80],[56,-77],[62,-78],[64,-87]],
  [[54,14],[55,21],[59,23],[60,30],[61,22],[65,25],[66,22],[63,18],[59,18],[56,16]],
  [[41,29],[42,35],[41,41],[44,39],[46,37],[46,31],[44,29]],
  [[37,53],[41,50],[45,47],[47,51],[45,53],[41,53],[37,54]],
];

function inPoly(la: number, lo: number, poly: [number, number][]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i] as [number, number];
    const b = poly[j] as [number, number];
    if (
      a[0] > la !== b[0] > la &&
      lo < ((b[1] - a[1]) * (la - a[0])) / (b[0] - a[0]) + a[1]
    )
      c = !c;
  }
  return c;
}

export function isLand(la: number, lo: number): boolean {
  if (la < -68) return true;
  if (WATER.some((p) => inPoly(la, lo, p))) return false;
  return LAND.some((p) => inPoly(la, lo, p));
}

/** Map projection: longitude 40..330 (Asia on the left, the sea in the middle, the US on the right). */
export function proj(la: number, lo: number): [number, number] {
  const L = lo < 40 ? lo + 360 : lo;
  return [((L - 40) / 290) * W, ((78 - la) / 136) * H];
}

/** Small deterministic random generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Step {
  /** Small mono label above the title (kept exactly as in the approved design). */
  label: string;
  title: string;
  text: string;
  day: number;
}

export const STEPS: Step[] = [
  {
    label: "DAY 0 · 5 MIN",
    title: "Tell us about you",
    text: "Name, email, phone",
    day: 0,
  },
  {
    label: "DAY 0 · 2 MIN",
    title: "Choose plan & pay",
    text: "See the total first",
    day: 0,
  },
  {
    label: "DAY 1",
    title: "Expert review",
    text: "We check every detail",
    day: 1,
  },
  {
    label: "DAY 2–7 · YOUR COMPANY",
    title: "Filed with the state",
    text: "Your company is formed",
    day: 4,
  },
  {
    label: "AFTER FORMATION",
    title: "EIN from the IRS",
    text: "Your US tax ID",
    day: 6,
  },
  {
    label: "AFTER EIN",
    title: "US bank account",
    text: "Ready to do business",
    day: 7,
  },
];
/* Where each step sits on the original curved route (design values). */
const CURVE_T = [0.02, 0.2, 0.38, 0.6, 0.8, 0.97];

export const [IX, IY] = proj(22, 78);
export const [UX, UY] = proj(39, -98);

type Pt = { x: number; y: number };

/** Point at a share of the cubic Bézier's length (the design's original curved route). */
function curvePoints(): Pt[] {
  const P0 = { x: IX, y: IY };
  const P1 = { x: IX + 260, y: IY + 330 };
  const P2 = { x: UX - 520, y: UY + 420 };
  const P3 = { x: UX, y: UY };
  const N = 4000;
  const pts: Pt[] = [];
  const len: number[] = [0];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    pts.push({
      x:
        u * u * u * P0.x +
        3 * u * u * t * P1.x +
        3 * u * t * t * P2.x +
        t * t * t * P3.x,
      y:
        u * u * u * P0.y +
        3 * u * u * t * P1.y +
        3 * u * t * t * P2.y +
        t * t * t * P3.y,
    });
    if (i > 0) {
      const a = pts[i - 1] as Pt;
      const b = pts[i] as Pt;
      len.push((len[i - 1] as number) + Math.hypot(b.x - a.x, b.y - a.y));
    }
  }
  const total = len[N] as number;
  return CURVE_T.map((share) => {
    const target = share * total;
    let i = 1;
    while (i < N && (len[i] as number) < target) i++;
    const l0 = len[i - 1] as number;
    const l1 = len[i] as number;
    const f = l1 > l0 ? (target - l0) / (l1 - l0) : 0;
    const a = pts[i - 1] as Pt;
    const b = pts[i] as Pt;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  });
}

/**
 * The US destination (USA label, skyline, the last star and the route's end) sits 20% of the
 * drawing height lower than in the design file (Amit, 2026-12-01).
 */
export const DEST_SHIFT = H * 0.2;

/** Milestone stars (6 steps) plus the end point in the US: the corners of the constellation route. */
export const VP: Pt[] = (() => {
  const pts = curvePoints();
  const last = pts[pts.length - 1] as Pt;
  pts[pts.length - 1] = { x: last.x, y: last.y + DEST_SHIFT };
  return [...pts, { x: UX, y: UY + DEST_SHIFT }];
})();

const SEG: number[] = [0];
for (let k = 1; k < VP.length; k++) {
  const a = VP[k - 1] as Pt;
  const b = VP[k] as Pt;
  SEG.push((SEG[k - 1] as number) + Math.hypot(b.x - a.x, b.y - a.y));
}
export const ROUTE_LEN = SEG[SEG.length - 1] as number;
/** Share of the route at which each step is reached. */
export const STEP_T: number[] = STEPS.map(
  (_, k) => (SEG[k] as number) / ROUTE_LEN,
);
export const ROUTE_D =
  "M" + VP.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" L");

/** Point and direction (degrees) at a share of the route. */
export function routeAt(p: number): { x: number; y: number; ang: number } {
  const L = Math.max(0, Math.min(1, p)) * ROUTE_LEN;
  let k = 1;
  while (k < VP.length - 1 && (SEG[k] as number) < L) k++;
  const a = VP[k - 1] as Pt;
  const b = VP[k] as Pt;
  const s0 = SEG[k - 1] as number;
  const s1 = SEG[k] as number;
  const f = s1 > s0 ? (L - s0) / (s1 - s0) : 0;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
  };
}

/** Top-left corner of each step card (design rules: alternate above / below, last one by the US). */
export const CARD_POS: Pt[] = STEPS.map((_, i) => {
  const P = VP[i] as Pt;
  // "EIN from the IRS" (i = 4) sits above its star so it does not cover the lowered skyline.
  const up = [1, 0, 1, 1, 1, 0][i];
  // "US bank account": just under the lowered skyline, beside its star and the route end.
  if (i === 5) return { x: UX - 120, y: UY + 118 + DEST_SHIFT + 34 };
  return {
    x: Math.min(W - 250, Math.max(30, P.x - 110)),
    y: up ? P.y - 150 : P.y + 40,
  };
});

/** Four-point star path. */
export function starPath(r1: number, r2: number, n = 4): string {
  let d = "";
  for (let k = 0; k < n * 2; k++) {
    const r = k % 2 ? r2 : r1;
    const a = (Math.PI * k) / n - Math.PI / 2;
    d +=
      (k ? "L" : "M") +
      (r * Math.cos(a)).toFixed(1) +
      "," +
      (r * Math.sin(a)).toFixed(1);
  }
  return d + "Z";
}

/** Skyline buildings [x, height, width] relative to the skyline origin. */
// prettier-ignore
export const BUILDINGS: [number, number, number][] = [
  [0, 60, 30], [34, 110, 34], [72, 80, 28], [104, 160, 36],
  [144, 120, 30], [178, 90, 34], [216, 140, 28], [248, 70, 30],
];
export const SKYLINE_ORIGIN = { x: UX - 120, y: UY + 118 + DEST_SHIFT };

export interface SkyWindow {
  x: number;
  y: number;
  /** 0..1: windows with a lower value switch on first. */
  order: number;
  color: string;
}

/** Skyline windows with a fixed-seed switch-on order and colour (mostly cyan, some warm yellow). */
export function skylineWindows(): SkyWindow[] {
  const rnd = seeded(20261201);
  const raw: { x: number; y: number }[] = [];
  for (const [x, h, w] of BUILDINGS)
    for (let yy = -h + 8; yy < -6; yy += 12)
      for (let xx = x + 5; xx < x + w - 6; xx += 9) raw.push({ x: xx, y: yy });
  const idx = raw.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j] as number, idx[i] as number];
  }
  const order = new Array<number>(raw.length);
  idx.forEach((rawIndex, k) => (order[rawIndex] = k / raw.length));
  return raw.map((w, i) => ({
    ...w,
    order: order[i] as number,
    color: rnd() < 0.25 ? "#FDE68A" : "#67E8F9",
  }));
}

/** The design's scroll easing. */
export const ease = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
