"use client";

import { useState, type FormEvent } from "react";

/** Longest message this box takes. */
const MAX_LENGTH = 100;

/** A message to the team, stored as an enquiry like the one from the website's Contact page. */
export function ContactForm({
  name,
  email,
}: Readonly<{ name: string; email: string }>) {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (message.trim().length < 10) {
      setResult({ ok: false, text: "Please write at least 10 characters." });
      return;
    }
    setBusy(true);
    setResult(null);
    const status = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, message: message.trim() }),
    })
      .then((response) => response.status)
      .catch(() => 0);
    setBusy(false);
    if (status === 204) {
      setMessage("");
      setResult({
        ok: true,
        text: "Message sent. Our team will reply by email.",
      });
    } else {
      setResult({
        ok: false,
        text:
          status === 429
            ? "You have sent several messages. Please try again in a few minutes."
            : "We could not send your message. Please try again.",
      });
    }
  }

  return (
    <form className="pt-card pt-contact-form" noValidate onSubmit={send}>
      <h2 className="pt-h2">Send us a message</h2>
      <p className="pt-muted">We will reply to {email}.</p>
      <label className="ui-label" htmlFor="contact-message">
        How can we help?
      </label>
      <textarea
        aria-describedby="contact-left"
        className="ui-input"
        id="contact-message"
        maxLength={MAX_LENGTH}
        onChange={(event) => setMessage(event.target.value)}
        rows={5}
        value={message}
      />
      <small className="pt-muted pt-count" id="contact-left">
        {MAX_LENGTH - message.length} characters left
      </small>
      {result ? (
        <p
          className={result.ok ? "pt-muted" : "form-error"}
          role={result.ok ? "status" : "alert"}
        >
          {result.text}
        </p>
      ) : null}
      <button className="pt-btn" disabled={busy} type="submit">
        {busy ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
