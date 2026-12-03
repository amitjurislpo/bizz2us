"use client";

import { useEffect } from "react";
import "./hero-bridge.css";
import { chipFrame } from "./markup";

/** How long one building stays lit. */
const GLOW_SECONDS = 0.9;

/**
 * Moves the business-type chips across the server-rendered bridge (see markup.ts).
 * Also lights the buildings one at a time in random order.
 * Paused while the hero is off-screen; with reduced motion the chips rest on the deck.
 */
export function HeroBridge() {
  useEffect(() => {
    const svg = document.getElementById("hbSvg");
    if (!svg) return;
    const chips = Array.from(svg.querySelectorAll<SVGGElement>(".hb-chip"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let last: number | null = null;
    let elapsed = 0;
    let visible = false;

    const towers = Array.from(svg.querySelectorAll<SVGGElement>(".hb-tower"));
    let queue: SVGGElement[] = [];
    let lit: SVGGElement | undefined;
    let nextGlow = 0;
    /** Every building gets one turn per round, in a shuffled order. */
    const glowNext = () => {
      if (!queue.length) {
        queue = [...towers].sort(() => Math.random() - 0.5);
        // Never the same building twice in a row.
        if (queue[0] === lit) queue.reverse();
      }
      lit?.classList.remove("hb-lit");
      lit = queue.shift();
      lit?.classList.add("hb-lit");
    };

    const draw = (now: number) => {
      if (last !== null) elapsed += (now - last) / 1000;
      last = now;
      if (elapsed >= nextGlow) {
        glowNext();
        nextGlow = elapsed + GLOW_SECONDS;
      }
      chips.forEach((chip, k) => {
        const { dx, opacity } = chipFrame(k, elapsed);
        chip.setAttribute("transform", `translate(${dx.toFixed(2)},0)`);
        chip.setAttribute("opacity", opacity.toFixed(3));
      });
      frame = requestAnimationFrame(draw);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      last = null;
      svg.classList.toggle("hb-paused", !visible);
      if (reduced.matches) {
        lit?.classList.remove("hb-lit");
        chips.forEach((chip) => {
          chip.removeAttribute("transform");
          chip.removeAttribute("opacity");
        });
      } else if (visible) {
        frame = requestAnimationFrame(draw);
      }
    };

    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1]?.isIntersecting ?? false;
      sync();
    });
    observer.observe(svg);
    reduced.addEventListener("change", sync);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return null;
}
