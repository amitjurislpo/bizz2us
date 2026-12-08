"use client";

import { useEffect } from "react";
import "./existing-company.css";
import { INITIAL_TOASTS, TOAST_GAP, UPDATES, toastStyle } from "./markup";

const INTERVAL_MS = 2200;
const MAX_TOASTS = 4;
const REMOVE_AFTER_MS = 700;

/**
 * Animates the "Already have a US company?" banner (see markup.ts): every 2.2 s a new
 * toast slides in at the top of the feed and the older ones move down, shrink and fade.
 * Runs only while the banner is on screen; does nothing for reduced motion.
 */
export function ExistingCompanyEnhancer() {
  useEffect(() => {
    const banner = document.getElementById("ecBanner");
    const feed = document.getElementById("ecFeed");
    if (!banner || !feed) return;
    const feedEl: HTMLElement = feed;

    // Server-rendered toasts, newest first.
    const els = Array.from(feedEl.children) as HTMLElement[];
    let next = INITIAL_TOASTS;
    let timer = 0;
    const timeouts = new Set<number>();
    let frame = 0;

    const gap = () => (feedEl.clientWidth < 400 ? 78 : TOAST_GAP);
    function place() {
      const g = gap();
      els.forEach((el, k) => {
        const s = toastStyle(k, g);
        el.style.top = `${s.top}px`;
        el.style.opacity = String(s.opacity);
        el.style.transform = `scale(${s.scale})`;
      });
    }

    function add() {
      const u = UPDATES[next % UPDATES.length];
      next++;
      const d = document.createElement("div");
      d.className = "ec-toast";
      const ti = document.createElement("div");
      ti.className = "ec-ti";
      ti.textContent = u.icon;
      const tx = document.createElement("div");
      tx.className = "ec-tx";
      const b = document.createElement("b");
      b.textContent = u.title;
      const sp = document.createElement("span");
      sp.textContent = `${u.service} · just now`;
      tx.append(b, sp);
      const ok = document.createElement("span");
      ok.className = "ec-ok";
      ok.textContent = "✓";
      d.append(ti, tx, ok);
      d.style.cssText = "top:-70px;opacity:0;transform:scale(.95)";
      feedEl.prepend(d);
      els.unshift(d);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(place);
      });
      if (els.length > MAX_TOASTS) {
        const old = els.pop();
        const t = window.setTimeout(() => {
          old?.remove();
          timeouts.delete(t);
        }, REMOVE_AFTER_MS);
        timeouts.add(t);
      }
    }

    // Narrow feeds use a 78px step; correct the server-rendered positions.
    place();

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        window.clearInterval(timer);
        timer = 0;
        if (entries[0]?.isIntersecting)
          timer = window.setInterval(add, INTERVAL_MS);
      },
      { threshold: 0.3 },
    );
    io.observe(banner);

    return () => {
      io.disconnect();
      window.clearInterval(timer);
      cancelAnimationFrame(frame);
      timeouts.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return null;
}
