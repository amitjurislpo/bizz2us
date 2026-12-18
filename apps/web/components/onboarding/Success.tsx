"use client";

import { formatUsd as usd } from "@bizz2us/core/client";
import { useEffect, useRef, useState } from "react";
import {
  addRegisteredAgentAction,
  type PayMethod,
} from "../../app/(marketing)/start/actions";
import { Spinner, confetti, track, useToast } from "./fx";
import { Icon } from "./icons";

export interface SuccessOrder {
  id: string;
  ref: string;
  planLabel: string;
  company: string;
  stateLabel: string;
  entityLabel: string;
  amountCents: number;
  methodLabel: string;
  method: PayMethod;
}

export function Success({
  order,
  first,
  email,
  ra,
  justPaid,
  raPriceCents,
}: {
  /** Registered agent price per state per year, from the database. */
  raPriceCents: number;
  order: SuccessOrder;
  first: string;
  email: string;
  ra: "included" | "paid" | "missing";
  justPaid: boolean;
}) {
  const [raState, setRaState] = useState(ra);
  const [busy, setBusy] = useState(false);
  const [later, setLater] = useState(false);
  const [error, setError] = useState("");
  const [toastNode, toast] = useToast();
  const heading = useRef<HTMLHeadingElement>(null);
  const raPrice = raPriceCents;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (justPaid) {
      confetti();
      // Drop ?paid=1 so a refresh does not throw confetti again.
      const url = new URL(window.location.href);
      url.searchParams.delete("paid");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, [justPaid]);

  const addAgent = async () => {
    setBusy(true);
    setError("");
    const res = await addRegisteredAgentAction({
      orderId: order.id,
      method: order.method,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    track("registered_agent_added", { state: order.stateLabel });
    setRaState("paid");
    confetti();
    toast("Registered agent added. We can now file your company.");
  };

  return (
    <div className="po-succ po-fade">
      <div className="po-big-ok">
        <Icon.check />
      </div>
      <h1 ref={heading} tabIndex={-1}>
        Payment successful
      </h1>
      <p className="po-lead">
        Welcome aboard{first ? `, ${first}` : ""}! Your order is confirmed and a
        receipt is on its way to {email || "your email"}.
      </p>
      <div className="po-receipt" data-testid="receipt">
        <span>Order</span>
        <b>{order.ref}</b>
        <span>Plan</span>
        <b>{order.planLabel}</b>
        <span>Company</span>
        <b>
          {order.company} · {order.stateLabel} {order.entityLabel}
        </b>
        <span>Paid</span>
        <b>
          {usd(order.amountCents)} · {order.methodLabel}
        </b>
      </div>

      {raState === "included" ? (
        <div
          className="po-ra"
          style={{
            borderColor: "rgba(52,211,153,.45)",
            background: "rgba(52,211,153,.05)",
          }}
        >
          <span className="po-lbl" style={{ color: "#6EE7B7" }}>
            INCLUDED IN YOUR PLAN
          </span>
          <h2>Registered agent: included in your plan ✓</h2>
          <p>
            Bizz2US One includes a registered agent in {order.stateLabel} for 12
            months, so we can file your company right away.
          </p>
        </div>
      ) : raState === "paid" ? (
        <div
          className="po-ra"
          style={{
            borderColor: "rgba(52,211,153,.45)",
            background: "rgba(52,211,153,.05)",
          }}
        >
          <span className="po-lbl" style={{ color: "#6EE7B7" }}>
            ADDED
          </span>
          <h2>Registered agent added ✓</h2>
          <p>
            {usd(raPrice)} paid for 12 months in {order.stateLabel}. We can now
            file your company with the state.
          </p>
        </div>
      ) : (
        <div className="po-ra" id="raBox">
          <span className="po-lbl">REQUIRED TO FILE YOUR COMPANY</span>
          <h2>Add your registered agent</h2>
          <p>
            US law requires every company to keep a registered agent in its
            formation state. Without one, {order.stateLabel} will not accept the
            filing.
          </p>
          <ul>
            <li>Registered agent in {order.stateLabel} for 12 months</li>
            <li>Receives legal and state notices for you</li>
            <li>Automated compliance reminders and annual report filing</li>
          </ul>
          <div className="po-pr">
            <b>{usd(raPrice)}</b>
            <span>/ year · per state</span>
          </div>
          <div className="po-ra-act">
            <button
              className="po-btn po-btn-primary"
              disabled={busy}
              onClick={() => void addAgent()}
              type="button"
            >
              {busy ? (
                <>
                  <Spinner />
                  Processing…
                </>
              ) : (
                `Add registered agent · Pay ${usd(raPrice)}`
              )}
            </button>
            <button
              className="po-btn po-btn-ghost"
              disabled={busy}
              onClick={() => {
                setLater(true);
                track("registered_agent_skipped", { state: order.stateLabel });
              }}
              type="button"
            >
              I&apos;ll decide later
            </button>
          </div>
          <p className="po-help" style={{ marginTop: 10 }}>
            Pays with {order.methodLabel}.{" "}
            <button
              className="po-linkbtn"
              onClick={() =>
                toast(
                  "Another payment method can be chosen once the live payment provider is connected.",
                )
              }
              type="button"
            >
              Use another method
            </button>
          </p>
          {error ? (
            <p className="po-errt" role="alert">
              {error}
            </p>
          ) : null}
          <div
            aria-live="polite"
            className="po-warnbox"
            id="raWarn"
            style={{ display: later ? "block" : "none" }}
          >
            No problem. We&apos;ll keep your order ready, but{" "}
            <b>
              we can&apos;t file your company until a registered agent is added
            </b>
            . You&apos;ll find this in your dashboard under &quot;Action
            needed&quot;.
          </div>
        </div>
      )}

      <div
        className="po-actions"
        style={{ maxWidth: 340, margin: "28px auto 0" }}
      >
        <a className="po-btn po-btn-light" href="/account/dashboard">
          Go to my dashboard <Icon.arrow />
        </a>
      </div>
      {toastNode}
    </div>
  );
}
