"use client";

import {
  formatInr,
  formatUsd as usd,
  type CheckoutQuote,
} from "@bizz2us/core/client";
import { useState } from "react";
import { payAction, type PayMethod } from "../../app/(marketing)/start/actions";
import { Spinner, track, useToast } from "./fx";

function Logos() {
  return (
    <span aria-hidden="true" className="po-logos">
      <i style={{ background: "#1A1F71" }}>VISA</i>
      <i style={{ background: "#EB001B" }}>MC</i>
      <i style={{ background: "#2E77BB" }}>AMEX</i>
      <i style={{ background: "#0E4C96" }}>JCB</i>
    </span>
  );
}

/** Groups digits as the user types (display only: card data is never sent to our server). */
function formatCard(v: string) {
  return v
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}
function formatExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}

export function Checkout({
  quote,
  inrRate,
}: {
  quote: CheckoutQuote;
  inrRate: number;
}) {
  const [cur, setCur] = useState<"usd" | "inr">("usd");
  const [pm, setPm] = useState<PayMethod>("card");
  const [savePm, setSavePm] = useState(
    quote.plan === "one" && quote.billing === "monthly",
  );
  const [cc, setCc] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [promo, setPromo] = useState("");
  const [promoMsg, setPromoMsg] = useState("");
  const [busy, setBusy] = useState<"" | "pay" | "amazon">("");
  const [qr, setQr] = useState(false);
  const [error, setError] = useState("");
  const [toastNode, toast] = useToast();

  const money = (cents: number) =>
    cur === "usd" ? usd(cents) : formatInr(cents, inrRate);
  const total = quote.totalCents;

  const pay = async () => {
    setError("");
    track("payment_started", { plan: quote.plan, method: pm, currency: cur });
    setBusy(pm === "amazon" ? "amazon" : "pay");
    const res = await payAction({ method: pm, currency: cur });
    if (res.ok) {
      track("payment_succeeded", { plan: quote.plan, method: pm });
      window.location.href = `/start/success?order=${encodeURIComponent(res.orderId)}&paid=1`;
      return;
    }
    track("payment_failed", { plan: quote.plan, method: pm });
    setBusy("");
    setQr(false);
    setError(res.error);
  };

  const onPay = () => {
    if (pm === "card") {
      const digits = cc.replace(/\s/g, "");
      if (
        digits.length < 15 ||
        exp.replace(/\D/g, "").length < 4 ||
        cvc.length < 3
      ) {
        toast("Enter card details (test mode: 4242 4242 4242 4242).");
        return;
      }
    }
    if (pm === "cashapp") {
      setQr(true);
      return;
    }
    void pay();
  };

  const methods: [
    PayMethod,
    string,
    React.ReactNode,
    React.ReactNode,
    React.ReactNode,
  ][] = [
    [
      "card",
      "Card",
      <Logos key="l" />,
      <span aria-hidden="true" key="e">
        💳
      </span>,
      <>
        <div className="po-fld" style={{ marginTop: 4 }}>
          <label htmlFor="cc">Card number</label>
          <input
            autoComplete="cc-number"
            className="po-inp"
            id="cc"
            inputMode="numeric"
            maxLength={19}
            onChange={(e) => setCc(formatCard(e.target.value))}
            placeholder="4242 4242 4242 4242"
            value={cc}
          />
        </div>
        <div className="po-row2">
          <div className="po-fld">
            <label htmlFor="exp">Expiry</label>
            <input
              autoComplete="cc-exp"
              className="po-inp"
              id="exp"
              inputMode="numeric"
              maxLength={7}
              onChange={(e) => setExp(formatExpiry(e.target.value))}
              placeholder="MM / YY"
              value={exp}
            />
          </div>
          <div className="po-fld">
            <label htmlFor="cvc">CVC</label>
            <input
              autoComplete="cc-csc"
              className="po-inp"
              id="cvc"
              inputMode="numeric"
              maxLength={4}
              onChange={(e) => setCvc(e.target.value.replace(/\D/g, ""))}
              placeholder="123"
              value={cvc}
            />
          </div>
        </div>
        <div className="po-help">
          Test mode: use 4242 4242 4242 4242, any future date, any CVC. Card
          details stay in your browser and are never sent to our servers.
        </div>
      </>,
    ],
    [
      "amazon",
      "Amazon Pay",
      null,
      <b key="e" style={{ fontSize: 11, color: "#FF9900" }}>
        pay
      </b>,
      <div className="po-note">
        ↗ After submission, you will be redirected to securely complete next
        steps with Amazon Pay.
      </div>,
    ],
    [
      "cashapp",
      "Cash App Pay",
      null,
      <b key="e" style={{ color: "#00D632" }}>
        $
      </b>,
      <div className="po-note">
        ▦ You will be shown a QR code to scan using Cash App.
      </div>,
    ],
  ];

  return (
    <div className="po-co po-fade">
      <div className="po-co-l">
        <h1 style={{ fontSize: 34 }} tabIndex={-1}>
          Checkout
        </h1>
        <p style={{ color: "var(--p-mu)" }}>
          Review your order and pay securely to continue forming your business.
        </p>
        <div className="po-stripe" style={{ margin: "4px 0 26px" }}>
          Secure payment · <b>test mode</b>, no real charge
        </div>

        <div className="po-lab" id="cur-l">
          Currency
        </div>
        <div aria-labelledby="cur-l" className="po-cur" role="group">
          <button
            aria-pressed={cur === "inr"}
            className={cur === "inr" ? "po-on" : ""}
            onClick={() => setCur("inr")}
            type="button"
          >
            <span aria-hidden="true">🇮🇳</span> {formatInr(total, inrRate)}
          </button>
          <button
            aria-pressed={cur === "usd"}
            className={cur === "usd" ? "po-on" : ""}
            onClick={() => setCur("usd")}
            type="button"
          >
            <span aria-hidden="true">🇺🇸</span> {usd(total)}
          </button>
        </div>
        <div className="po-help">
          1 USD ≈ ₹{inrRate.toFixed(2).replace(/\.00$/, "")} (illustrative).
          Your bank may apply exchange rates and fees. You are charged in USD.
        </div>

        <div className="po-lab" id="pm-l" style={{ marginTop: 24 }}>
          Payment method
        </div>
        <div aria-labelledby="pm-l" className="po-pm" role="radiogroup">
          {methods.map(([id, name, logos, end, body]) => (
            <div className={`po-pmo${pm === id ? " po-on" : ""}`} key={id}>
              <label>
                <input
                  checked={pm === id}
                  name="pm"
                  onChange={() => setPm(id)}
                  type="radio"
                  value={id}
                />
                {name}
                {logos}
                <span className="po-end">{end}</span>
              </label>
              <div className="po-pmb">{body}</div>
            </div>
          ))}
        </div>

        <label className="po-save-pref">
          <input
            checked={savePm}
            onChange={(e) => setSavePm(e.target.checked)}
            style={{ accentColor: "#3B82F6", marginTop: 3 }}
            type="checkbox"
          />
          <span>
            <b>Save payment preferences</b>
            Save time paying for purchases in the future for this company.
          </span>
        </label>
      </div>

      <div className="po-co-r">
        <div className="po-lab">
          <label htmlFor="promo">Promo code</label>
        </div>
        <div className="po-promo">
          <input
            className="po-inp"
            id="promo"
            maxLength={40}
            onChange={(e) => setPromo(e.target.value)}
            placeholder="Enter code"
            style={{ maxWidth: 220 }}
            value={promo}
          />
          <button
            className="po-btn po-btn-ghost"
            onClick={() => {
              const v = promo.trim();
              setPromoMsg(
                v
                  ? `"${v}" is not a valid code.${quote.plan === "start" ? " The launch discount is already applied." : ""}`
                  : "Enter a promo code.",
              );
            }}
            type="button"
          >
            Apply
          </button>
        </div>
        <div
          aria-live="polite"
          className="po-help"
          style={{ color: promoMsg ? "var(--p-warn)" : undefined }}
        >
          {promoMsg}
        </div>

        <div className="po-lab" style={{ marginTop: 26 }}>
          Order summary
        </div>
        <div className="po-sum" data-testid="order-summary">
          {quote.items.map((l) => (
            <div className="po-r" key={l.label}>
              <span>{l.label}</span>
              <span>{money(l.amountCents)}</span>
            </div>
          ))}
          {quote.discounts.map((l) => (
            <div className="po-r po-disc" key={l.label}>
              <span>{l.label}</span>
              <span>−{money(-l.amountCents)}</span>
            </div>
          ))}
          <div className="po-r po-tot">
            <span>Total due today</span>
            <span data-testid="total-today">{money(total)}</span>
          </div>
          {cur === "inr" ? <small>≈ {usd(total)} USD</small> : null}
        </div>
        {quote.note ? (
          <p className="po-help" style={{ marginTop: 10 }}>
            {quote.note}
          </p>
        ) : null}
        {quote.plan === "start" ? (
          <div className="po-note-y">
            Registered agent (required to file your company) is not included in
            Start. You can add it right after this payment.
          </div>
        ) : null}
        {error ? (
          <p className="po-errt" role="alert" style={{ marginTop: 14 }}>
            {error}
          </p>
        ) : null}
        <div className="po-actions">
          <button
            className="po-btn po-btn-light"
            disabled={busy !== ""}
            id="payBtn"
            onClick={onPay}
            type="button"
          >
            {busy ? (
              <>
                <Spinner />
                {busy === "amazon"
                  ? "Redirecting to Amazon Pay…"
                  : "Processing payment…"}
              </>
            ) : (
              `Pay ${money(total)}`
            )}
          </button>
          <a className="po-back" href="/start?step=account">
            Back
          </a>
        </div>
      </div>

      {qr ? (
        <div
          className="po-modal po-on"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setQr(false);
          }}
        >
          <div
            aria-labelledby="qr-t"
            aria-modal="true"
            className="po-mbox"
            role="dialog"
          >
            <button
              aria-label="Close"
              className="po-x"
              disabled={busy !== ""}
              onClick={() => setQr(false)}
              type="button"
            >
              ×
            </button>
            <div aria-hidden="true" className="po-qr-test">
              QR code
              <br />
              <small>
                appears here when the live payment provider is connected
              </small>
            </div>
            <b id="qr-t" style={{ color: "#00A82D" }}>
              $ Cash App Pay
            </b>
            <p style={{ fontSize: 13, color: "#374151", margin: "6px 0 16px" }}>
              Use Cash App to scan and pay {money(total)}.
            </p>
            <button
              className="po-btn po-btn-primary po-btn-block"
              disabled={busy !== ""}
              onClick={() => void pay()}
              type="button"
            >
              {busy ? (
                <>
                  <Spinner />
                  Confirming…
                </>
              ) : (
                "Confirm test payment"
              )}
            </button>
            <p style={{ fontSize: 11, color: "#9CA3AF", marginTop: 10 }}>
              Test mode · no real charge
            </p>
          </div>
        </div>
      ) : null}
      {toastNode}
    </div>
  );
}
