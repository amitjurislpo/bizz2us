"use client";

import type { Lock } from "@bizz2us/core";
import {
  LockNotice,
  OtpInput,
  ResendCodeButton,
  ShieldBadge,
  useLock,
} from "@bizz2us/ui";
import { useState, type FormEvent } from "react";
import {
  codeLockStatus,
  passwordLockStatus,
  passwordSignIn,
  verifyCode,
} from "./actions";

const PASSWORD_LOCK_KEY = "bizz2us-customer-locked-email";
const CODE_LOCK_KEY = "bizz2us-customer-code-locked-email";

const EMAIL_RE =
  /^(?!.*\.\.)[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

const SENT_MESSAGE = "Valid for 10 minutes.";

async function requestCode(email: string): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    return data?.error ?? "We could not send a code right now. Try again.";
  } catch {
    return "We could not send a code right now. Try again.";
  }
}

export function LoginForm({
  next,
  mode = "login",
}: {
  next: string;
  mode?: "login" | "signup";
}) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordReply, setPasswordReply] = useState<Lock | null>(null);
  const [codeReply, setCodeReply] = useState<Lock | null>(null);
  const passwordBlock = useLock(
    passwordReply,
    passwordLockStatus,
    (blockedEmail) => {
      // Back on the password view, where the countdown belongs. Sign-up has no password box.
      if (mode !== "login") return;
      setEmail((typed) => typed || blockedEmail);
      setUsePassword(true);
    },
    PASSWORD_LOCK_KEY,
  );
  const codeBlock = useLock(
    codeReply,
    codeLockStatus,
    (blockedEmail) => setEmail((typed) => typed || blockedEmail),
    CODE_LOCK_KEY,
  );
  // A block holds back one way in for one account: after wrong passwords the emailed code still
  // works, and the other way round.
  const { lock, left } =
    step === "email" && usePassword ? passwordBlock : codeBlock;
  const locked = left > 0 && lock?.email === email.trim().toLowerCase();

  /** Back to the first step, keeping the email or leaving the box empty. */
  function restart(keptEmail: string) {
    setEmail(keptEmail);
    setStep("email");
    setCode("");
    setMsg("");
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (locked) return;
    if (!EMAIL_RE.test(email.trim()) || !password) {
      setMsg("Enter your email and password.");
      return;
    }
    setBusy(true);
    setMsg("");
    const result = await passwordSignIn(email.trim(), password);
    if (result.ok) {
      window.location.href = next;
      return;
    }
    // With a block, the countdown says what went wrong and goes away when it ends.
    if (result.lock) {
      setPasswordReply(result.lock);
      setMsg("");
    } else setMsg(result.error);
    setPassword("");
    setBusy(false);
  }

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    if (locked) return;
    if (!EMAIL_RE.test(email.trim())) {
      setMsg("Please enter a valid email address, e.g. name@company.com.");
      return;
    }
    setBusy(true);
    setMsg("");
    const error = await requestCode(email.trim());
    if (error) {
      setMsg(error);
    } else {
      setStep("code");
      setMsg(SENT_MESSAGE);
    }
    setBusy(false);
  }

  async function submitCode(e?: FormEvent) {
    e?.preventDefault();
    if (locked) return;
    if (code.length !== 6) {
      setMsg("Enter all 6 digits of the code.");
      return;
    }
    setBusy(true);
    setMsg("");
    const result = await verifyCode(email.trim(), code);
    if (result.ok) {
      window.location.href = next;
      return;
    }
    if (result.lock) {
      setCodeReply(result.lock);
      // The countdown takes this line's place and leaves nothing behind when it ends.
      setMsg("");
    } else setMsg(result.error);
    setCode("");
    setBusy(false);
  }

  return (
    <form
      className="card form"
      noValidate
      onSubmit={
        step === "code" ? submitCode : usePassword ? submitPassword : sendCode
      }
    >
      <ShieldBadge>For Bizz2US Customers</ShieldBadge>
      {step === "email" ? (
        <div className="field">
          <label className="req" htmlFor="lgEmail">
            Email
          </label>
          <input
            autoComplete="email"
            id="lgEmail"
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
            type="email"
            value={email}
          />
        </div>
      ) : (
        <div className="field otp-field">
          <label className="req">6-digit code sent to {email}</label>
          <OtpInput autoFocus disabled={busy} onChange={setCode} value={code} />
        </div>
      )}
      {step === "email" && usePassword ? (
        <div className="field">
          <label className="req" htmlFor="lgPassword">
            Password
          </label>
          <input
            autoComplete="current-password"
            id="lgPassword"
            onChange={(e) => setPassword(e.target.value)}
            required
            type="password"
            value={password}
          />
        </div>
      ) : null}
      {locked && lock ? (
        <LockNotice lock={lock} left={left} />
      ) : msg && step === "email" ? (
        <p aria-live="polite" className="muted" style={{ fontSize: 14 }}>
          {msg}
        </p>
      ) : null}
      {step === "code" ? (
        <div className="code-note muted">
          {msg && !locked ? <span aria-live="polite">{msg}</span> : null}
          <ResendCodeButton
            className="text-link"
            disabled={locked}
            label="Resend Code"
            onResend={async () => {
              setCode("");
              const error = await requestCode(email.trim());
              return error ?? undefined;
            }}
          />
        </div>
      ) : null}
      <button
        className="btn btn-primary btn-lg"
        disabled={busy || locked || (step === "code" && code.length !== 6)}
        type="submit"
      >
        {step === "email"
          ? usePassword
            ? "Log in"
            : "Email me a code"
          : mode === "signup"
            ? "Sign in"
            : "Log in"}
      </button>
      {step === "email" && mode === "login" ? (
        <button
          className="btn btn-outline"
          onClick={() => {
            setUsePassword(!usePassword);
            setPassword("");
            setMsg("");
          }}
          type="button"
        >
          {usePassword ? "Email me a code instead" : "Use password instead"}
        </button>
      ) : null}
      {step === "code" ? (
        <div className="auth-links">
          <button onClick={() => restart(email)} type="button">
            ← Back
          </button>
          <button onClick={() => restart("")} type="button">
            {mode === "signup"
              ? "Use a different email"
              : "Sign in with a different account"}
          </button>
        </div>
      ) : null}
    </form>
  );
}
