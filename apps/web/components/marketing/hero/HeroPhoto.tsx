"use client";

import { useEffect } from "react";
import "./hero-photo.css";
import { HERO_PHOTO_CHIPS } from "./business-types";

const SVG_NS = "http://www.w3.org/2000/svg";
/** Seconds each business-type chip takes to cross the deck. */
const PER = 4.2;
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

    const chips = HERO_PHOTO_CHIPS.map(({ emoji, label }) => {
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
        el("text", { x: -w / 2 + 13, y: 5, "font-size": 13 }, emoji),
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
      const n = Math.floor(elapsed / PER) % chips.length;
      const u = (elapsed % PER) / PER;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      chips.forEach((g, k) => {
        if (k === n) placeChip(g, e, Math.min(1, u / 0.12, (1 - u) / 0.12));
        else g.setAttribute("opacity", "0");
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

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      carsG.replaceChildren();
      chipsG.replaceChildren();
      hero.classList.remove("hp-paused");
    };
  }, []);

  return null;
}
