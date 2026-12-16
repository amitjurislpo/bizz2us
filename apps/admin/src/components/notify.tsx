"use client";

import { useEffect, useState } from "react";
import { Toast } from "./Toast";

/** What an action reports back: either what went wrong or what was done. */
export interface ActionResult {
  error: string | null;
  notice?: string | null;
}

const EVENT = "admin-result";

/**
 * Shows the result as the floating message. It is shown by the panel layout, not by the form, so
 * it stays when the row or page that asked for it is gone.
 */
export function notify(result: ActionResult | null | undefined): void {
  if (!result?.error && !result?.notice) return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { ...result } }));
}

/** An action for useActionState that also shows its result. */
export function notifying<T extends ActionResult>(
  action: (previous: T, data: FormData) => Promise<T>,
) {
  return async (previous: T, data: FormData): Promise<T> => {
    const result = await action(previous, data);
    notify(result);
    return result;
  };
}

/** A plain form for a server component whose action has something to report. */
export function ActionForm({
  action,
  className,
  children,
}: Readonly<{
  action: (data: FormData) => Promise<ActionResult>;
  className?: string;
  children: React.ReactNode;
}>) {
  return (
    <form
      action={async (data) => notify(await action(data))}
      className={className}
    >
      {children}
    </form>
  );
}

/** Mounted once, in the panel layout. */
export function Toaster() {
  const [result, setResult] = useState<ActionResult | null>(null);

  useEffect(() => {
    const show = (event: Event) =>
      setResult((event as CustomEvent<ActionResult>).detail);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  if (!result) return null;
  return (
    <Toast
      signal={result}
      tone={result.error ? "error" : "success"}
      seconds={result.error ? 6 : 4}
    >
      {result.error ?? result.notice}
    </Toast>
  );
}
