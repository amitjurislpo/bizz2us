"use client";

import { useEffect } from "react";
import "./hero-photo.css";
import { HERO_PHOTO_CHIPS } from "./business-types";
import { VIEWBOX_DESKTOP, VIEWBOX_MOBILE } from "./photo-data";

const SVG_NS = "http://www.w3.org/2000/svg";
/** Seconds each business-type chip takes to cross the deck (slow and steady). */
const PER = 11;
const CAR_COUNT = 18;

/** Seeded random: the same traffic on every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  text?: string,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

/**
 * Brings the server-rendered photo hero (photo-markup.ts) to life: car lights both
 * ways on the bridge, one business-type chip at a time gliding along the deck.
 * No mouse parallax: Amit asked that the photo stay still on hover. Paused off-screen; static with reduced motion.
 */
export function HeroPhoto() {
  useEffect(() => {
    const hero = document.getElementById("hero");
    const svg = document.getElementById("hpSvg") as SVGSVGElement | null;
    const deckA = document.getElementById("hpDeckA") as SVGPathElement | null;
    const deckB = document.getElementById("hpDeckB") as SVGPathElement | null;
    const deck = document.getElementById("hpDeck") as SVGPathElement | null;
    const carsG = document.getElementById("hpCars");
    const chipsG = document.getElementById("hpChips");
    if (!hero || !svg || !deckA || !deckB || !deck || !carsG || !chipsG) return;

    const rnd = seeded(20261208);
    const lenA = deckA.getTotalLength();
    const lenB = deckB.getTotalLength();
    const lenD = deck.getTotalLength();

    const cars = Array.from({ length: CAR_COUNT }, (_, k) => {
      const odd = k % 2 === 1;
      const node = el("circle", {
        r: odd ? 1.4 : 1.7,
        fill: odd ? "#FCA5A5" : "#FFF7D6",
        filter: "url(#hpGl)",
      });
      carsG.appendChild(node);
      return {
        path: odd ? deckB : deckA,
        len: odd ? lenB : lenA,
        off: rnd(),
        speed: 0.035 + rnd() * 0.03,
        node,
      };
    });

    const chips = HERO_PHOTO_CHIPS.map(({ icon, label }) => {
      const w = 44 + label.length * 8.2;
      const g = el("g", { opacity: 0 });
      const pill = el("g", { transform: "translate(0,-40)" });
      pill.append(
        el("rect", {
          x: -w / 2,
          y: -15,
          width: w,
          height: 30,
          rx: 15,
          fill: "rgba(5,7,13,.82)",
          stroke: "#22D3EE",
          "stroke-opacity": 0.7,
        }),
        (() => {
          // 24-unit line icon scaled to 15px, vertically centred in the pill.
          const ic = el("g", {
            transform: `translate(${-w / 2 + 12},-7.5) scale(0.625)`,
            fill: "none",
            stroke: "#22D3EE",
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          });
          for (const d of icon) ic.appendChild(el("path", { d }));
          return ic;
        })(),
        el("text", { x: -w / 2 + 34, y: 5, class: "hp-chip-text" }, label),
        el("path", { d: "M-6 15 L0 23 L6 15Z", fill: "rgba(5,7,13,.82)" }),
      );
      g.append(
        pill,
        el("circle", { r: 4, fill: "#22D3EE", filter: "url(#hpGl)" }),
      );
      chipsG.appendChild(g);
      return g;
    });

    const placeChip = (g: SVGGElement, share: number, opacity: number) => {
      const q = deck.getPointAtLength(share * lenD);
      g.setAttribute(
        "transform",
        `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})`,
      );
      g.setAttribute("opacity", opacity.toFixed(2));
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last: number | null = null;
    let elapsed = 0;
    let visible = false;

    const draw = (now: number) => {
      if (last !== null) elapsed += (now - last) / 1000;
      last = now;
      for (const c of cars) {
        const q = c.path.getPointAtLength(
          ((c.off + elapsed * c.speed) % 1) * c.len,
        );
        c.node.setAttribute("cx", q.x.toFixed(1));
        c.node.setAttribute("cy", q.y.toFixed(1));
      }
      // A new chip leaves the start every PER / 2, i.e. when the one before it is halfway across,
      // so two chips are on the deck at once (the next one starts while the last is mid-way).
      const gap = PER / 2;
      const newest = Math.floor(elapsed / gap);
      const oldest = Math.max(0, Math.floor((elapsed - PER) / gap) + 1);
      const shown = new Map<number, number>();
      for (let j = oldest; j <= newest; j++) {
        shown.set(j % chips.length, (elapsed - j * gap) / PER);
      }
      chips.forEach((g, k) => {
        const u = shown.get(k);
        if (u === undefined) g.setAttribute("opacity", "0");
        else placeChip(g, u, Math.min(1, u / 0.1, (1 - u) / 0.1));
      });
      frame = requestAnimationFrame(draw);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      last = null;
      hero.classList.toggle("hp-paused", !visible);
      if (reduced.matches) {
        svg.pauseAnimations();
        carsG.style.display = "none";
        chips.forEach((g, k) =>
          k === 0 ? placeChip(g, 0.5, 1) : g.setAttribute("opacity", "0"),
        );
        return;
      }
      carsG.style.display = "";
      if (visible) {
        svg.unpauseAnimations();
        frame = requestAnimationFrame(draw);
      } else {
        svg.pauseAnimations();
      }
    };

    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1]?.isIntersecting ?? false;
      sync();
    });
    observer.observe(hero);
    reduced.addEventListener("change", sync);

    // "LIVE World → USA" sits just left of the One WTC spire tip, level with the
    // beacon, so it never covers it. Measured, because the photo scales with the screen.
    const live = hero.querySelector<HTMLElement>(".tag.hp-live");
    const tagbox = live?.offsetParent as HTMLElement | null;
    const beacon = svg.querySelector<SVGCircleElement>(".bcn");
    const placeLiveTag = () => {
      if (!live || !tagbox || !beacon || tagbox.offsetWidth === 0) return;
      const box = tagbox.getBoundingClientRect();
      const b = beacon.getBoundingClientRect();
      // The site renders #app with CSS zoom: convert screen px to the tag's own px.
      const z = box.width / tagbox.offsetWidth || 1;
      const cx = (b.left + b.width / 2 - box.left) / z;
      const cy = (b.top + b.height / 2 - box.top) / z;
      const gap = 30;
      live.style.right = "auto";
      live.style.left = `${Math.max(0, cx - gap - live.offsetWidth)}px`;
      live.style.top = `${Math.max(0, cy - live.offsetHeight / 2)}px`;
    };

    // Framing: the whole photo zoomed out on desktop, bridge + skyline crop on mobile.
    let fitFrame = 0;
    const fit = () => {
      const f = window.innerWidth < 1000 ? VIEWBOX_MOBILE : VIEWBOX_DESKTOP;
      svg.setAttribute("viewBox", f.box);
      svg.setAttribute("preserveAspectRatio", f.par);
      placeLiveTag();
    };
    const onResize = () => {
      cancelAnimationFrame(fitFrame);
      fitFrame = requestAnimationFrame(fit);
    };
    fit();
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fitFrame);
      window.removeEventListener("resize", onResize);
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      carsG.replaceChildren();
      chipsG.replaceChildren();
      hero.classList.remove("hp-paused");
    };
  }, []);

  return null;
}
