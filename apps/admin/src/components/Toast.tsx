"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * A message that floats at the top of the screen, so the page under it never moves.
 * `signal` is the action result: a new one shows the message again. With `seconds={null}` it stays
 * until closed (used for things that must be copied, such as a temporary password).
 */
export function Toast({
  signal,
  tone,
  seconds = 4,
  children,
}: Readonly<{
  signal: object;
  tone: "success" | "error";
  seconds?: number | null;
  children: ReactNode;
}>) {
  const [closed, setClosed] = useState<object | null>(null);

  useEffect(() => {
    if (seconds === null) return;
    const timer = setTimeout(() => setClosed(signal), seconds * 1000);
    return () => clearTimeout(timer);
  }, [signal, seconds]);

  // Action results only arrive in the browser, so `document` exists whenever there is one to show.
  if (closed === signal || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`toast toast-${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <div>{children}</div>
      <button
        type="button"
        className="toast-close"
        aria-label="Close message"
        onClick={() => setClosed(signal)}
      >
        ×
      </button>
    </div>,
    document.body,
  );
}
