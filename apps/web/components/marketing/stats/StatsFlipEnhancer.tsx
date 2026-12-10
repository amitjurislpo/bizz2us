"use client";

import { useEffect } from "react";
import "./stats.css";

const DURATION = 1600;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Brings the server-rendered stat cards (stats/markup.ts) to life: when they scroll
 * into view they flip in one after another, then each number counts up from 0 and
 * glows once. Plays once per page load. With reduced motion the final numbers stay.
 */
export function StatsFlipEnhancer() {
  useEffect(() => {
    const sec = document.getElementById("jsStats");
    if (!sec) return;
    const nums = Array.from(sec.querySelectorAll<HTMLElement>(".js-n"));

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sec.classList.add("go");
      return;
    }

    const frames = new Set<number>();
    const timers: number[] = [];
    const fmt = (el: HTMLElement, v: number) =>
      v.toFixed(Number(el.dataset.dec ?? 0));

    for (const el of nums) el.textContent = fmt(el, 0);

    // Arm (hide) the cards without animating the hide itself.
    const inners = Array.from(sec.querySelectorAll<HTMLElement>(".js-inner"));
    for (const i of inners) i.style.transition = "none";
    sec.classList.add("armed");
    void sec.offsetWidth;
    for (const i of inners) i.style.transition = "";

    const count = (el: HTMLElement, delay: number) => {
      const to = Number(el.dataset.to ?? 0);
      timers.push(
        window.setTimeout(() => {
          const t0 = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, (now - t0) / DURATION);
            el.textContent = fmt(el, to * ease(t));
            if (t < 1) {
              const id = requestAnimationFrame((n) => {
                frames.delete(id);
                step(n);
              });
              frames.add(id);
            } else {
              const num = el.parentElement;
              if (num) {
                num.classList.remove("land");
                void num.offsetWidth;
                num.classList.add("land");
              }
            }
          };
          step(t0);
        }, delay),
      );
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        sec.classList.add("go");
        nums.forEach((el, i) => count(el, 900 + i * 150));
      },
      { threshold: 0.35 },
    );
    observer.observe(sec);

    return () => {
      observer.disconnect();
      for (const id of frames) cancelAnimationFrame(id);
      for (const t of timers) clearTimeout(t);
      sec.classList.remove("armed", "go");
      // Leave the content correct if the component unmounts mid-animation.
      for (const el of nums)
        el.textContent = fmt(el, Number(el.dataset.to ?? 0));
    };
  }, []);

  return null;
}
