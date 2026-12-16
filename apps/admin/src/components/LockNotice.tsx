"use client";

import { useEffect, useRef, useState } from "react";
import type { Lock } from "../lib/lockout";

/** Only the email is remembered; how long is left always comes from the server. */
const STORAGE_KEY = "bizz2us-admin-locked-email";

type Held = Lock & { until: number };

/**
 * The running block and its seconds left. It survives a reload or going back, because the last
 * blocked email is asked about again. This only drives the screen: the server refuses every try
 * during a block, whatever the browser does.
 */
export function useLock(
  reply: Lock | null | undefined,
  lookUp: (email: string) => Promise<Lock | null>,
  onRestore?: (email: string) => void,
): { lock: Lock | null; left: number } {
  const [held, setHeld] = useState<Held | null>(null);
  const [now, setNow] = useState(0);
  // Kept in a ref so that restoring runs once, not on every render.
  const callbacks = useRef({ lookUp, onRestore });
  const replied = useRef(false);

  function hold(lock: Lock) {
    const at = Date.now();
    setNow(at);
    setHeld({ ...lock, until: at + lock.seconds * 1000 });
  }

  useEffect(() => {
    const email = window.localStorage.getItem(STORAGE_KEY);
    if (!email) return;
    let gone = false;
    callbacks.current.lookUp(email).then((lock) => {
      // A newer reply to a submit wins over the restored one.
      if (gone || replied.current) return;
      if (!lock) return window.localStorage.removeItem(STORAGE_KEY);
      hold(lock);
      callbacks.current.onRestore?.(lock.email);
    });
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => {
    if (!reply) return;
    replied.current = true;
    window.localStorage.setItem(STORAGE_KEY, reply.email);
    const start = setTimeout(() => hold(reply), 0);
    return () => clearTimeout(start);
  }, [reply]);

  useEffect(() => {
    if (!held) return;
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (at >= held.until) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [held]);

  const left = held ? Math.max(0, Math.ceil((held.until - now) / 1000)) : 0;
  return { lock: held, left };
}

/** "15 sec", "9 min 05 sec", "1 hr 00 min 00 sec". */
function timeLeft(seconds: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours) return `${hours} hr ${pad(minutes)} min ${pad(rest)} sec`;
  if (minutes) return `${minutes} min ${pad(rest)} sec`;
  return `${rest} sec`;
}

/** The failed try and the running countdown. */
export function LockNotice({
  lock,
  left,
}: Readonly<{ lock: Lock; left: number }>) {
  return (
    <p role="alert" className="lock-notice">
      <strong>{lock.title}</strong>
      <span aria-hidden="true">Try again in {timeLeft(left)}</span>
    </p>
  );
}
