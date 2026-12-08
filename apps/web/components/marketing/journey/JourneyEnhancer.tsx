"use client";

import { useEffect } from "react";
import "./journey.css";
import {
  STEPS,
  STEP_T,
  ROUTE_LEN,
  W,
  H,
  ease,
  isLand,
  proj,
  routeAt,
  seeded,
} from "./geometry";

const MOBILE = 700;

/** Decorative dotted world map (drawn in the browser to keep the page HTML small). */
function dotsMarkup(): string {
  let s = "";
  for (let la = 76; la > -56; la -= 2.1)
    for (let lo = 40; lo < 330; lo += 2.1) {
      const LO = lo > 180 ? lo - 360 : lo;
      if (!isLand(la, LO)) continue;
      const [x, y] = proj(la, LO);
      const us = la > 25 && la < 49 && LO < -67 && LO > -125;
      const ind = la > 8 && la < 33 && LO > 68 && LO < 89;
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${us || ind ? 2.6 : 2}" fill="${us ? "rgba(125,211,252,.55)" : ind ? "rgba(34,211,238,.6)" : "rgba(148,163,184,.34)"}"/>`;
    }
  return s;
}

/** Small twinkling background stars (fixed seed). */
function skyMarkup(): string {
  const rnd = seeded(7);
  let s = "";
  for (let k = 0; k < 150; k++) {
    const cx = rnd() * W;
    const cy = rnd() * H;
    const r = rnd() * 1.3 + 0.3;
    const ph = rnd() * 6;
    s += `<circle class="jy-tw" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity=".3" data-s="${ph.toFixed(2)}"/>`;
  }
  return s;
}

/**
 * Runs the home page journey animation on the server-rendered markup (see markup.ts):
 * scroll moves the 3D building along the constellation (one floor added per step), stars ignite, cards fade in,
 * the skyline lights up and "Your US company is ready" shows on arrival.
 */
export function JourneyEnhancer() {
  useEffect(() => {
    const root = document.getElementById("jstory");
    const track = document.getElementById("jyTrack");
    const svg = document.getElementById("jySvg");
    if (!root || !track || !svg) return;
    const section: HTMLElement = root;
    const stage = root.querySelector<HTMLElement>(".jy-stage");
    /** The site header stays on screen; the pinned stage starts below it. */
    const headerHeight = () =>
      document.querySelector("header.site")?.getBoundingClientRect().height ??
      0;
    let headPx = -1;
    /** Keeps the pin offset equal to the header height (it can change once fonts and the logo load). */
    const setHead = (h = headerHeight()) => {
      if (h === headPx) return;
      headPx = h;
      section.style.setProperty("--jy-head", `${h}px`);
    };
    setHead();
    const q = <T extends Element>(sel: string) => root.querySelector<T>(sel);
    const qa = <T extends Element>(sel: string) =>
      Array.from(root.querySelectorAll<T>(sel));

    const dots = q("#jyDots");
    if (dots && !dots.childElementCount) dots.innerHTML = dotsMarkup();
    const sky = q("#jySky");
    if (sky && !sky.childElementCount) sky.innerHTML = skyMarkup();

    const live = q<SVGPathElement>("#jyLive");
    const prog = q<HTMLElement>("#jyProg");
    const dayEl = q<HTMLElement>("#jyDay");
    const cont = q<SVGGElement>("#jyCont");
    const body = q<SVGGElement>("#jyBody");
    const glow = q<SVGEllipseElement>("#jySkGlow");
    const beacon = q<SVGCircleElement>("#jyBeacon");
    const done = q<SVGTextElement>("#jyDone");
    const cards = qa<SVGGElement>(".jy-card");
    const items = qa<HTMLLIElement>("#jyList li");
    const stars = qa<SVGGElement>(".jy-st");
    const trail = qa<SVGCircleElement>(".jy-tr");
    const wins = qa<SVGRectElement>(".jy-win");
    const twinkle = qa<SVGCircleElement>(".jy-tw");
    const floors = qa<SVGGElement>(".jy-fl");
    /** Floors shown last frame; floor DOM is touched only when it changes. */
    let lastShown = -1;
    if (done) done.style.transition = "opacity .6s";
    if (live) {
      live.style.strokeDasharray = String(ROUTE_LEN);
      live.style.strokeDashoffset = String(ROUTE_LEN);
    }

    const setAspect = () => {
      const mobile = innerWidth <= MOBILE;
      svg.setAttribute(
        "preserveAspectRatio",
        mobile ? "xMidYMid meet" : "xMidYMid slice",
      );
    };
    setAspect();

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** When each skyline star was reached (they flash once, then hide). 0 = not reached. */
    const arrivedAt: Record<number, number> = {};
    function render(p: number, now: number) {
      section.dataset.progress = p.toFixed(3);
      const P = routeAt(p);
      if (live) live.style.strokeDashoffset = String(ROUTE_LEN * (1 - p));
      if (prog) prog.style.width = `${p * 100}%`;

      let day = 0;
      let reached = 0;
      STEPS.forEach((s, i) => {
        const on = p >= (STEP_T[i] as number) - 0.004;
        const c = cards[i];
        if (c) {
          c.setAttribute("opacity", on ? "1" : "0");
          c.setAttribute(
            "transform",
            `translate(${c.dataset.x},${Number(c.dataset.y) + (on ? 0 : 10)})`,
          );
          c.classList.toggle("on", on);
        }
        items[i]?.classList.toggle("on", on);
        if (on) {
          day = s.day;
          reached = i + 1;
        }
      });

      // Building floors: 1 base + 1 per reached step. Lower floors' windows are lit
      // (warm), the newest top floor stays cool cyan.
      const shown = p < 0.002 ? 1 : 1 + reached;
      if (shown !== lastShown) {
        lastShown = shown;
        for (const g of floors) {
          const f = Number(g.dataset.f);
          g.classList.toggle("on", f < shown);
          const lit = f < shown - 1;
          g.querySelectorAll<SVGPolygonElement>(".jy-bw").forEach((w) => {
            const right = w.classList.contains("jy-bwr");
            w.setAttribute(
              "fill",
              lit
                ? right
                  ? "rgba(253,230,138,.75)"
                  : "#FDE68A"
                : right
                  ? "rgba(165,243,252,.25)"
                  : "rgba(165,243,252,.35)",
            );
          });
        }
      }
      if (dayEl) dayEl.textContent = String(day).padStart(2, "0");

      for (const g of stars) {
        const k = Number(g.dataset.k);
        const t = k < STEPS.length ? (STEP_T[k] as number) : 1;
        const on = p >= t - 0.004;
        const hit = Math.max(0, 1 - Math.abs(p - t) / 0.03);
        const sg = g.querySelector(".jy-sg");
        const base = `translate(${g.dataset.x},${g.dataset.y})`;
        if (k >= STEPS.length - 1) {
          // Stars inside the skyline: glow once on arrival (time-based), then stay hidden.
          if (on && !arrivedAt[k]) arrivedAt[k] = now;
          if (!on) arrivedAt[k] = 0;
          const u = arrivedAt[k] ? Math.min(1, (now - arrivedAt[k]) / 1100) : 0;
          const a =
            on && !reduced
              ? Math.max(0, u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75)
              : 0;
          g.setAttribute("opacity", String(a));
          sg?.setAttribute("opacity", String(a));
          g.setAttribute(
            "transform",
            `${base} rotate(${(now / 40) % 360}) scale(${0.8 + u * 0.9})`,
          );
          g.classList.toggle("on", a > 0);
          continue;
        }
        g.setAttribute("opacity", on ? "1" : ".3");
        sg?.setAttribute("opacity", on ? String(0.75 + 0.25 * hit) : "0");
        const spin = on && !reduced ? (now / 40) % 360 : 0;
        g.setAttribute(
          "transform",
          `${base} rotate(${spin}) scale(${on ? 1 + 0.5 * hit : 0.7})`,
        );
        g.classList.toggle("on", on);
      }

      if (!reduced)
        for (const s of twinkle)
          s.setAttribute(
            "opacity",
            String(0.2 + 0.2 * Math.sin(now / 700 + Number(s.dataset.s))),
          );

      // Building: moves along the line, stays upright (stands just above the route point),
      // fades and shrinks into the skyline on arrival, as the container did.
      const arr = Math.max(0, (p - 0.97) / 0.03);
      if (cont) {
        cont.setAttribute("transform", `translate(${P.x},${P.y})`);
        cont.setAttribute("opacity", String(p < 0.002 ? 0 : 1 - arr));
      }
      const lift = 24;
      body?.setAttribute(
        "transform",
        `translate(0,${-lift}) scale(${1 - arr * 0.5})`,
      );
      for (const d of trail) {
        const tp = routeAt(p - (Number(d.dataset.k) + 1) * 0.008);
        d.setAttribute("cx", String(tp.x));
        d.setAttribute("cy", String(tp.y));
        d.style.display = p > 0.01 && p < 0.99 ? "" : "none";
      }

      // Skyline windows light up with progress; all lit, glow and blinking beacon at the end.
      for (const w of wins)
        w.setAttribute(
          "fill",
          Number(w.dataset.o) < p * 0.85 + arr * 0.15
            ? (w.dataset.c as string)
            : "#1E293B",
        );
      glow?.setAttribute("opacity", String(0.35 + 0.65 * arr));
      beacon?.setAttribute(
        "opacity",
        arr > 0 && (reduced || Math.sin(now / 220) > 0) ? "1" : ".25",
      );
      done?.setAttribute("opacity", arr >= 1 ? "1" : "0");
      section.classList.toggle("jy-done", arr >= 1);
    }

    const progress = () => {
      // Pinned range: from the track top reaching the header bottom until the stage stops.
      const head = headerHeight();
      setHead(head);
      const r = track.getBoundingClientRect();
      const stageH = stage ? stage.getBoundingClientRect().height : innerHeight;
      const span = r.height - stageH;
      const share = span > 0 ? (head - r.top) / span : 0;
      // Sub-pixel scroll positions can stop just short of the end; treat the last 0.5% as arrived.
      return ease(share > 0.995 ? 1 : Math.max(0, share));
    };

    if (reduced) {
      // No movement: show the finished journey.
      render(1, performance.now());
      const onResize = () => {
        setAspect();
        setHead();
      };
      addEventListener("resize", onResize);
      return () => removeEventListener("resize", onResize);
    }

    let visible = false;
    let raf = 0;
    const loop = () => {
      raf = 0;
      if (!visible) return;
      render(progress(), performance.now());
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(track);
    const onResize = () => {
      setAspect();
      setHead();
      render(progress(), performance.now());
    };
    addEventListener("resize", onResize);
    render(progress(), performance.now());

    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}
