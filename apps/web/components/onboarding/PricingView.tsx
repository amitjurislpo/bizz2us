"use client";

import { formatUsd as usd, type PricingCatalog } from "@juris/core/client";
import { useState, type ReactNode } from "react";
import { track } from "./fx";
import { Icon } from "./icons";

const RANGES = ["$0–$10k", "$10k–$25k", "$25k–$50k", "$50k–$100k", "$100k+"];

function Feat({ items, x = false }: { items: string[]; x?: boolean }) {
  return (
    <ul
      className={`po-feat${x ? " po-x" : ""}`}
      style={x ? { marginTop: 9 } : undefined}
    >
      {items.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  );
}

function StartLink({
  href,
  label,
  className = "po-btn po-btn-light",
  plan,
  children,
}: {
  href: string;
  label: string;
  className?: string;
  plan: string;
  children?: ReactNode;
}) {
  return (
    <a
      className={className}
      href={href}
      onClick={() => track("pricing_cta_clicked", { plan, label })}
      style={className.includes("primary") ? undefined : { marginTop: 18 }}
    >
      {label}
      {children}
    </a>
  );
}

function Svc({
  icon,
  title,
  tag,
  feat,
  x = [],
  right,
  tabs,
  req,
  small,
}: {
  icon: ReactNode;
  title: string;
  tag: string;
  feat: string[];
  x?: string[];
  right: ReactNode;
  tabs?: ReactNode;
  req?: string;
  small?: string;
}) {
  return (
    <div className="po-svc">
      <div>
        <div className="po-si">{icon}</div>
        <h3>{title}</h3>
        <div className="po-tag">{tag}</div>
        {tabs}
        <Feat items={feat} />
        {x.length ? <Feat items={x} x /> : null}
        {req ? <span className="po-req">{req}</span> : null}
        {small ? (
          <p style={{ color: "var(--p-mu2)", fontSize: 12.5, marginTop: 10 }}>
            {small}
          </p>
        ) : null}
      </div>
      <div className="po-rt">
        {right}
        <div>
          <StartLink
            href="/start?plan=start"
            label="Get started"
            plan={`start:${title}`}
          />
        </div>
      </div>
    </div>
  );
}

function Tabs<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div aria-label={label} className="po-tabs" role="group">
      {options.map(([id, text]) => (
        <button
          aria-pressed={value === id}
          className={value === id ? "po-on" : ""}
          key={id}
          onClick={() => onChange(id)}
          type="button"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function PricingView({
  catalog: P,
  draft,
}: {
  /** Prices from the database, loaded by the page. */
  catalog: PricingCatalog;
  draft: boolean;
}) {
  const [oneBill, setOneBill] = useState<"monthly" | "once">("monthly");
  const [mailTab, setMailTab] = useState<"basic" | "premium">("basic");
  const [taxTab, setTaxTab] = useState<"ccorp" | "smllc">("ccorp");
  const [acc, setAcc] = useState(2);
  const one = P.one;
  const isOnce = oneBill === "once";
  const mail = P.mailroom[mailTab];

  return (
    <div className="po-container po-fade">
      <section className="po-pr-hero">
        <div className="po-eyebrow">Bundle &amp; Save</div>
        <h1>
          The only two products you need to{" "}
          <span className="po-grad">start and run</span> your company.
        </h1>
        <p>
          Start your company stress-free with Start and Juris One, everything
          you need to start, grow and stay compliant, for a fraction of the
          cost.
        </p>
        {draft ? (
          <div style={{ marginTop: 14 }}>
            <span className="po-draft">Draft prices · to confirm</span>
          </div>
        ) : null}
        <div className="po-plans">
          <div className="po-plan">
            <div className="po-pi">
              <Icon.bolt />
            </div>
            <h3>Start</h3>
            <span className="po-offer">
              OFFER · Formation at just {usd(P.start.priceCents)}. Limited time.
            </span>
            <div className="po-price">
              <b>{usd(P.start.priceCents)}</b>
              <s>{usd(P.start.listCents)}</s>
            </div>
            <div className="po-per">USD · One-time fee</div>
            <StartLink
              href="/start?plan=start"
              label="Get started"
              plan="start"
            />
            <Feat
              items={[
                "Company formation in Delaware or Wyoming",
                "Expedited Tax ID (EIN) setup",
                "All essential formation documents",
                "Help opening a US business bank account",
                "Operating agreement or bylaws",
                "Lifetime expert support from our CA/CS team",
              ]}
            />
            <span className="po-req">
              Registered agent services are required for incorporation
            </span>
          </div>
          <div className="po-plan po-one">
            <div className="po-pi">
              <Icon.cube />
            </div>
            <h3>
              Juris One <span className="po-new">New</span>
            </h3>
            <div className="po-sub">
              All the tools you need to run your company from day one.
            </div>
            <div className="po-price">
              {/* key: the price pops each time the billing switches */}
              <b className="po-pop" key={oneBill}>
                {isOnce ? usd(one.onceCents) : usd(one.monthlyCents)}
              </b>
              <s>{isOnce ? usd(one.yearlyCents) : usd(one.listCents)}</s>
              <span className="po-save">
                {isOnce
                  ? `Save ${usd(one.yearlyCents - one.onceCents)}`
                  : `${one.discountPercent}% off`}
              </span>
            </div>
            <div className="po-per">
              {isOnce
                ? `Pay once for the year · instead of ${usd(one.yearlyCents)}`
                : `Monthly · Billed yearly at ${usd(one.yearlyCents)}`}
            </div>
            <div
              aria-label="Juris One billing"
              className="po-bill"
              role="group"
            >
              <button
                aria-pressed={!isOnce}
                className={isOnce ? "" : "po-on"}
                onClick={() => setOneBill("monthly")}
                type="button"
              >
                Monthly
              </button>
              <button
                aria-pressed={isOnce}
                className={isOnce ? "po-best po-on" : "po-best"}
                onClick={() => setOneBill("once")}
                type="button"
              >
                <span className="po-best-tag">
                  Best value · Save {usd(one.yearlyCents - one.onceCents)}
                </span>
                Pay once · {usd(one.onceCents)}
              </button>
            </div>
            <div>
              <StartLink
                href={`/start?plan=one&billing=${oneBill}`}
                label="Start with Juris One"
                plan={`one:${oneBill}`}
              />
            </div>
            <div className="po-addons">
              <div className="po-addon">
                <div className="po-ai">
                  <Icon.mail />
                </div>
                <b>Mailroom Premium</b>
                <s>{usd(P.oneIncludedListCents.mailroomPremium)}</s>
                <p>Secure a premium physical address and virtual mailbox</p>
              </div>
              <div className="po-addon">
                <div className="po-ai">
                  <Icon.shield />
                </div>
                <b>Registered Agent</b>
                <s>{usd(P.oneIncludedListCents.registeredAgent)}</s>
                <p>Compliance reminders and annual report filings</p>
              </div>
              <div className="po-addon">
                <div className="po-ai">
                  <Icon.calc />
                </div>
                <b>Accounting</b>
                <s>{usd(P.oneIncludedListCents.accounting)}</s>
                <p>Integrated accounting. Tax-ready financials.</p>
              </div>
              <div className="po-addon">
                <div className="po-ai">
                  <Icon.tax />
                </div>
                <b>Tax Filing</b>
                <s>{usd(P.oneIncludedListCents.tax)}</s>
                <p>File state and federal taxes for your LLC or C-Corp</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="po-stand">
        <div className="po-stand-head">
          <div>
            <div className="po-eyebrow">Stand-alone</div>
            <h2>
              Alternatively, choose and customise only the products you need
            </h2>
          </div>
          <div className="po-pill-save">
            <i />
            Save up to {usd(P.oneSavesUpToCents)} a year with Juris One
          </div>
        </div>

        <Svc
          feat={[
            "AI-powered, human-managed bookkeeping",
            "Direct bookkeeper live chat",
            "Industry-specific transaction categorisation",
            "Continuous automatic book reconciliation",
            "Dedicated accounting dashboard",
            "Easy financial data exports",
          ]}
          icon={<Icon.calc />}
          right={
            <>
              <div className="po-range">
                <span className="po-lbl">{RANGES[acc]}</span>
                <input
                  aria-label="Expected monthly expenses"
                  max={4}
                  min={0}
                  onChange={(e) => setAcc(Number(e.target.value))}
                  type="range"
                  value={acc}
                />
                <small>Select your expected monthly expenses</small>
              </div>
              <div className="po-big">{usd(P.accounting.monthlyCents)}</div>
              <div className="po-per">
                monthly or {usd(P.accounting.yearlyCents)} annually{" "}
                <span className="po-save">{P.accounting.savePercent}% off</span>
              </div>
            </>
          }
          tag="Integrated accounting. Tax-ready financials."
          title="Accounting"
        />

        <Svc
          feat={
            mailTab === "basic"
              ? [
                  "One physical business address in the state of your choice",
                  "Unlimited incoming mail, scans and recycling",
                  "Unlimited digital storage",
                  "Shipping via all major carriers",
                ]
              : [
                  "Premium physical address (NYC, San Francisco or Florida)",
                  "Unlimited incoming mail, scans and recycling",
                  "Unlimited digital storage",
                  "Shipping via all major carriers",
                  "Digitise files in-app and send via paper mail",
                ]
          }
          icon={<Icon.mail />}
          req="A US address is required for incorporation."
          right={
            <>
              <div className="po-big">{usd(mail.monthlyCents)}</div>
              <div className="po-per">
                monthly or {usd(mail.yearlyCents)} annually{" "}
                <span className="po-save">{mail.savePercent}% off</span>
              </div>
            </>
          }
          tabs={
            <Tabs
              label="Mailroom plan"
              onChange={setMailTab}
              options={[
                ["basic", "Basic"],
                ["premium", "Premium"],
              ]}
              value={mailTab}
            />
          }
          tag="Get a physical address and virtual mailbox"
          title="Mailroom"
          x={
            mailTab === "basic"
              ? [
                  "Digitise files in-app and send via paper mail",
                  "Premium physical address (NYC, San Francisco or Florida)",
                ]
              : []
          }
        />

        <Svc
          feat={[
            "Registered agent available in all 50 states",
            "Foreign qualification available in all 50 states",
            "Visual compliance dashboard and document access",
            "Automated state compliance reminders",
            "State annual report and franchise tax filings",
          ]}
          icon={<Icon.shield />}
          req="Registered agent services are required for incorporation"
          right={
            <>
              <div className="po-big">
                {usd(P.registeredAgent.yearlyPerStateCents)}
              </div>
              <div className="po-per">Annually · Per state</div>
            </>
          }
          small="State fees (for example foreign qualification) or taxes owed are paid separately."
          tag="Ensure compliance across every state"
          title="Registered Agent"
        />

        <Svc
          feat={
            taxTab === "ccorp"
              ? [
                  "Form 5472",
                  "Unlimited Forms 1099-NEC or 1099-MISC",
                  "Corporate tax return (Form 1120)",
                  "Unlimited state or city returns",
                  "Unlimited Forms K1 and 1065",
                  "Filing an extension with the IRS (if needed)",
                ]
              : [
                  "Form 5472 + pro-forma 1120",
                  "Filing an extension with the IRS (if needed)",
                  "State annual filings where required",
                ]
          }
          icon={<Icon.tax />}
          right={
            <>
              <div className="po-big">
                {taxTab === "ccorp" ? (
                  usd(P.tax.ccorpCents)
                ) : P.tax.smllcCents === null ? (
                  <span style={{ fontSize: 30 }}>Price to confirm</span>
                ) : (
                  usd(P.tax.smllcCents)
                )}
              </div>
              <div className="po-per">Annually · Per package</div>
            </>
          }
          tabs={
            <Tabs
              label="Tax filing package"
              onChange={setTaxTab}
              options={[
                ["ccorp", "C-Corps & Multi-Member LLCs"],
                ["smllc", "Non-US owned Single-Member LLCs"],
              ]}
              value={taxTab}
            />
          }
          tag="File state and federal taxes for your LLC or C-Corp"
          title="Tax Filing"
        />
      </section>

      <div className="po-cta-band">
        <h2>Get started with Juris Consultants USA</h2>
        <p>
          Start, grow and manage your business. We are with you at each step of
          the way.
        </p>
        <StartLink
          className="po-btn po-btn-primary"
          href="/start?plan=start"
          label="Start my business"
          plan="start:cta-band"
        >
          {" "}
          <Icon.arrow />
        </StartLink>
      </div>
    </div>
  );
}
