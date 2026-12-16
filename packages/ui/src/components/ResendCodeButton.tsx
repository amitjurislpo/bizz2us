"use client";

import { useEffect, useState } from "react";

export interface ResendCodeButtonProps {
  /** Sends a fresh code. Return an error message to show, or nothing on success. */
  onResend: () => Promise<string | void>;
  /** Seconds to wait before the button works again. Match the server's cooldown. */
  cooldownSeconds?: number;
  /** Start the countdown straight away (use right after a code was sent). */
  startCoolingDown?: boolean;
  className?: string;
  label?: string;
  /** Switches the button off for a reason of the page's own, such as a sign-in block. */
  disabled?: boolean;
}

/** How long the button says that the code went out. */
const SENT_SECONDS = 4;

/** "Resend code" button with a countdown, so people cannot spam the email. */
export function ResendCodeButton({
  onResend,
  cooldownSeconds = 30,
  startCoolingDown = true,
  className = "ui-button ui-button-outline",
  label = "Resend code",
  disabled = false,
}: ResendCodeButtonProps) {
  const [remaining, setRemaining] = useState(
    startCoolingDown ? cooldownSeconds : 0,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(false), SENT_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [sent]);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  async function resend() {
    setBusy(true);
    setMessage(null);
    try {
      const error = await onResend();
      if (error) {
        setMessage(error);
      } else {
        setSent(true);
        setRemaining(cooldownSeconds);
      }
    } catch {
      setMessage("We could not send a code right now. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className={className}
        disabled={disabled || busy || remaining > 0}
        onClick={resend}
        type="button"
      >
        {sent ? (
          <span aria-live="polite">✓ New code sent</span>
        ) : remaining > 0 ? (
          `${label} in ${remaining}s`
        ) : busy ? (
          "Sending..."
        ) : (
          label
        )}
      </button>
      {message ? (
        <p aria-live="polite" className="muted" style={{ fontSize: 14 }}>
          {message}
        </p>
      ) : null}
    </>
  );
}
