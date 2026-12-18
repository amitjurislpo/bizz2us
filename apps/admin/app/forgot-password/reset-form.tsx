"use client";

import {
  Button,
  Input,
  LockNotice,
  OtpInput,
  ResendCodeButton,
  useLock,
} from "@bizz2us/ui";
import Link from "next/link";
import { useActionState, useState } from "react";
import { PasswordInput } from "../../src/components/PasswordInput";
import { isStrongPassword, PASSWORD_RULES } from "../../src/lib/password-rules";
import { lockStatusAction, type FormState } from "../login/actions";
import { requestResetCodeAction, resetPasswordAction } from "./actions";

const initial: FormState = { error: null };
// Shared with the sign-in screen: it is the same block.
const LOCKED_EMAIL_KEY = "bizz2us-admin-locked-email";

export function ResetForm() {
  // A new round starts the form again from step 1; "Back" keeps the email.
  const [round, setRound] = useState({ id: 0, email: "" });
  return (
    <Steps
      key={round.id}
      prefill={round.id === 0}
      initialEmail={round.email}
      onRestart={(email) => setRound({ id: round.id + 1, email })}
    />
  );
}

function Steps({
  prefill,
  initialEmail,
  onRestart,
}: Readonly<{
  prefill: boolean;
  initialEmail: string;
  onRestart: (email: string) => void;
}>) {
  const [codeState, requestCode, sending] = useActionState(
    requestResetCodeAction,
    initial,
  );
  const [resetState, reset, resetting] = useActionState(
    resetPasswordAction,
    initial,
  );
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const ready =
    code.length === 6 && isStrongPassword(password) && confirm === password;
  const { lock, left } = useLock(
    codeState.notice ? resetState.lock : codeState.lock,
    lockStatusAction,
    (blockedEmail) => {
      if (prefill) setEmail((typed) => typed || blockedEmail);
    },
    LOCKED_EMAIL_KEY,
  );
  const locked = left > 0 && lock?.email === email.trim().toLowerCase();

  if (resetState.notice && !resetState.error) {
    return (
      <div className="stack">
        <p role="status">{resetState.notice}</p>
        <Link href="/login">Go to sign in</Link>
      </div>
    );
  }

  if (!codeState.notice) {
    return (
      <form action={requestCode} className="stack" noValidate>
        <p className="muted">We will email you a 6-digit code.</p>
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        {locked && lock ? (
          <LockNotice lock={lock} left={left} />
        ) : codeState.error && !codeState.lock ? (
          <p role="alert" className="form-error">
            {codeState.error}
          </p>
        ) : null}
        <Button type="submit" disabled={sending || locked}>
          {sending ? "Sending..." : "Email me a reset code"}
        </Button>
        <p className="muted">
          <Link href="/login">Back to sign in</Link>
        </p>
      </form>
    );
  }

  return (
    <form action={reset} className="stack" noValidate>
      <p role="status">{codeState.notice}</p>
      <input type="hidden" name="email" value={email} />
      <div className="ui-field">
        <span className="ui-label">Email code</span>
        <OtpInput autoFocus name="otpCode" onChange={setCode} value={code} />
      </div>
      <PasswordInput
        label="New password"
        name="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
      />
      <PasswordInput
        label="Confirm password"
        name="confirm"
        autoComplete="new-password"
        value={confirm}
        onChange={setConfirm}
      />
      <ul className="pw-rules">
        {[
          ...PASSWORD_RULES.map((rule) => ({
            label: rule.label,
            done: rule.test(password),
          })),
          {
            label: "Passwords match",
            done: confirm !== "" && confirm === password,
          },
        ].map((rule) => (
          <li key={rule.label} className={rule.done ? "done" : undefined}>
            <span aria-hidden="true">{rule.done ? "✓" : ""}</span>
            {rule.label}
            <span className="sr-only">{rule.done ? " done" : " needed"}</span>
          </li>
        ))}
      </ul>
      {locked && lock ? (
        <LockNotice lock={lock} left={left} />
      ) : resetState.error && !resetState.lock ? (
        <p role="alert" className="form-error">
          {resetState.error}
        </p>
      ) : null}
      <Button type="submit" disabled={resetting || locked || !ready}>
        {resetting ? "Saving..." : "Set new password"}
      </Button>
      <ResendCodeButton
        disabled={locked}
        onResend={async () => {
          const data = new FormData();
          data.set("email", email);
          const result = await requestResetCodeAction(initial, data);
          setCode("");
          return result.error ?? undefined;
        }}
      />
      <div className="auth-links">
        <button type="button" onClick={() => onRestart(email)}>
          ← Back
        </button>
        <Link href="/login">Back to sign in</Link>
      </div>
    </form>
  );
}
