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
import {
  lockStatusAction,
  loginAction,
  requestLoginCodeAction,
  type FormState,
} from "./actions";

const initial: FormState = { error: null };
const LOCKED_EMAIL_KEY = "bizz2us-admin-locked-email";

export function LoginForm() {
  // A new round starts the form again from step 1; "Back" keeps the email.
  const [round, setRound] = useState({ id: 0, email: "" });
  return (
    <Steps
      key={round.id}
      // After "different account" the box must stay empty.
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
    requestLoginCodeAction,
    initial,
  );
  const [loginState, login, signingIn] = useActionState(loginAction, initial);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const codeSent = codeState.error === null && codeState.notice;
  const reply = codeSent ? loginState.lock : codeState.lock;
  const { lock, left } = useLock(
    reply,
    lockStatusAction,
    (blockedEmail) => {
      if (prefill) setEmail((typed) => typed || blockedEmail);
    },
    LOCKED_EMAIL_KEY,
  );
  // A block belongs to one account; another email is not held back by it.
  const locked = left > 0 && lock?.email === email.trim().toLowerCase();
  // Restored blocks come without the words that say what was wrong.
  const shown =
    lock && !codeSent && !lock.title.startsWith("Invalid")
      ? { ...lock, title: `Invalid email or password. ${lock.title}` }
      : lock;

  if (!codeSent) {
    return (
      <form action={requestCode} className="stack" noValidate>
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
        />
        {locked && shown ? (
          <LockNotice lock={shown} left={left} />
        ) : codeState.error && !codeState.lock ? (
          <p role="alert" className="form-error">
            {codeState.error}
          </p>
        ) : null}
        <Button type="submit" disabled={sending || locked}>
          {sending ? "Sending code..." : "Email me a code"}
        </Button>
        <p className="muted">
          <Link href="/forgot-password">Forgot password?</Link>
        </p>
      </form>
    );
  }

  return (
    <form action={login} className="stack" noValidate>
      <p role="status">{codeState.notice}</p>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="password" value={password} />
      <div className="ui-field">
        <span className="ui-label">Email code</span>
        <OtpInput autoFocus name="otpCode" onChange={setCode} value={code} />
      </div>
      {locked && shown ? (
        <LockNotice lock={shown} left={left} />
      ) : loginState.error && !loginState.lock ? (
        <p role="alert" className="form-error">
          {loginState.error}
        </p>
      ) : null}
      <Button type="submit" disabled={signingIn || locked || code.length !== 6}>
        {signingIn ? "Signing in..." : "Sign in"}
      </Button>
      <ResendCodeButton
        disabled={locked}
        onResend={async () => {
          const data = new FormData();
          data.set("email", email);
          data.set("password", password);
          const result = await requestLoginCodeAction(initial, data);
          setCode("");
          return result.error ?? undefined;
        }}
      />
      <div className="auth-links">
        <button type="button" onClick={() => onRestart(email)}>
          ← Back
        </button>
        <button type="button" onClick={() => onRestart("")}>
          Sign in with a different account
        </button>
      </div>
    </form>
  );
}
