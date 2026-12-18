"use client";

import { createFunnelEvent, type FunnelEventName } from "@bizz2us/core/client";
import { useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * Funnel tracking: pushes to window.dataLayer (picked up by GTM/GA when it is added later) and
 * fires a "bizz2us:funnel" DOM event. Nothing is sent anywhere else.
 */
export function track(
  name: FunnelEventName,
  props: Record<string, string | number | boolean> = {},
): void {
  if (typeof window === "undefined") return;
  const event = createFunnelEvent(name, props);
  window.dataLayer?.push({ event: `bizz2us_${name}`, ...props });
  window.dispatchEvent(new CustomEvent("bizz2us:funnel", { detail: event }));
  if (process.env.NODE_ENV === "development") {
    console.debug("[funnel]", event.name, event.props);
  }
}

export function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Confetti burst from the prototype (skipped for prefers-reduced-motion). */
export function confetti(): void {
  if (typeof window === "undefined" || reducedMotion()) return;
  const c = document.createElement("canvas");
  c.className = "po-confetti";
  c.setAttribute("aria-hidden", "true");
  document.querySelector(".jpo")?.appendChild(c);
  const x = c.getContext("2d");
  if (!x) {
    c.remove();
    return;
  }
  c.width = innerWidth;
  c.height = innerHeight;
  const colors = [
    "#3B82F6",
    "#22D3EE",
    "#E879F9",
    "#FDE68A",
    "#34D399",
    "#F472B6",
    "#A78BFA",
  ];
  // Fewer pieces on small screens (lighter on mobile).
  const count = innerWidth < 600 ? 90 : 170;
  const P = Array.from({ length: count }, () => ({
    x: Math.random() * c.width,
    y: -20 - Math.random() * c.height * 0.5,
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.25,
    w: 6 + Math.random() * 6,
    h: 3 + Math.random() * 5,
    c: colors[Math.floor(Math.random() * colors.length)] ?? "#3B82F6",
  }));
  const t0 = performance.now();
  const frame = (t: number) => {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of P) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.r += p.vr;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.r);
      x.fillStyle = p.c;
      x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      x.restore();
    }
    if (t - t0 < 3200) requestAnimationFrame(frame);
    else c.remove();
  };
  requestAnimationFrame(frame);
}

/** The prototype's toast: one message at a time, hides after 3 seconds. */
export function useToast(): [React.ReactNode, (message: string) => void] {
  const [msg, setMsg] = useState("");
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const show = useCallback((message: string) => {
    setMsg(message);
    setOn(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 3000);
  }, []);
  const node = (
    <div
      aria-live="polite"
      className={`po-toast${on ? " po-on" : ""}`}
      role="status"
    >
      {msg}
    </div>
  );
  return [node, show];
}

export function Spinner() {
  return <span aria-hidden="true" className="po-spin" />;
}
