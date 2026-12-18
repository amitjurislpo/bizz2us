"use client";

import {
  ENTITY_ENDINGS,
  FORMATION_OPTIONS,
  PASSWORD_RULES,
  formationOption,
  formatUsd as usd,
  generateStrongPassword,
  isValidEmail,
  passwordMeetsRules,
  passwordScore,
  validateCompanyName,
  type FormationOptionId,
  type OnboardingDraftData,
  type PricingCatalog,
} from "@bizz2us/core/client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createAccountAction,
  googleStartAction,
  saveDraftAction,
  updateNamesAction,
} from "../../app/(marketing)/start/actions";
import { BuildPanel, Stepper } from "./BuildPanel";
import { Spinner, confetti, track, useToast } from "./fx";
import { Icon } from "./icons";
import { STEP_KEYS } from "./steps";

export interface OnboardingAccount {
  loggedIn: boolean;
  /** Just came back from Google sign-in: show "Signed in with Google". */
  google: boolean;
  first: string;
  last: string;
  email: string;
}

/** Earliest step whose earlier answers are complete (guards deep links and refreshes). */
function allowedStep(step: number, d: OnboardingDraftData): number {
  if (step >= 2 && !d.industry) return 1;
  if (step >= 3 && !d.formation) return 2;
  return step;
}

const ANSWER_KEYS: (keyof OnboardingDraftData)[] = [
  "plan",
  "billing",
  "industry",
  "other",
  "formation",
  "name",
  "ending",
  "first",
  "last",
];

export function Onboarding({
  initial,
  initialStep,
  account,
  googleOn,
  saveOnMount,
  catalog,
  industries,
  formations,
}: {
  /** Prices from the database, loaded by the page. */
  catalog: PricingCatalog;
  /** Business types from admin Settings. */
  industries: readonly string[];
  /** State and type choices whose state is switched on in admin. */
  formations: readonly FormationOptionId[];
  initial: OnboardingDraftData;
  initialStep: number;
  account: OnboardingAccount;
  googleOn: boolean;
  /** Values from the link (e.g. ?plan=one) that are not saved yet. */
  saveOnMount: boolean;
}) {
  const [d, setD] = useState<OnboardingDraftData>(initial);
  const dRef = useRef(initial);
  const [step, setStep] = useState(() => allowedStep(initialStep, initial));
  const [email, setEmail] = useState(account.email);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);
  const [nameErr, setNameErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [exists, setExists] = useState(false);
  const [toastNode, toast] = useToast();
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSaved = useRef(JSON.stringify(initial));

  const formation = formationOption(d.formation);
  const google = account.loggedIn && account.google;

  /* ---------- saving answers as the visitor goes ---------- */
  const persist = useCallback((next: OnboardingDraftData, now = false) => {
    const answers = Object.fromEntries(
      ANSWER_KEYS.map((k) => [k, next[k]]),
    ) as Partial<OnboardingDraftData>;
    const json = JSON.stringify(answers);
    if (json === lastSaved.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const run = () => {
      lastSaved.current = json;
      void saveDraftAction(answers);
    };
    if (now) run();
    else saveTimer.current = setTimeout(run, 500);
  }, []);

  const update = (patch: Partial<OnboardingDraftData>, now = false) => {
    // Saved outside the state updater (a server action must not run during render).
    const next = { ...dRef.current, ...patch };
    dRef.current = next;
    setD(next);
    persist(next, now);
  };

  useEffect(() => {
    if (saveOnMount) {
      lastSaved.current = "";
      persist(initial, true);
    }
  }, []);

  /* ---------- steps in the URL (browser Back works) ---------- */
  useEffect(() => {
    const url = new URL(window.location.href);
    const key = STEP_KEYS[step] ?? "";
    const target = key ? `/start?step=${key}` : "/start";
    if (firstRender.current) {
      // Drop ?plan=… from the address so a refresh does not apply it again.
      window.history.replaceState({ step }, "", target);
    } else if (url.pathname + url.search !== target) {
      window.history.pushState({ step }, "", target);
    }
    track("onboarding_step_viewed", { step: step + 1, key: key || "intro" });
    if (!firstRender.current) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
    firstRender.current = false;
  }, [step]);

  useEffect(() => {
    const onPop = () => {
      const key = new URL(window.location.href).searchParams.get("step") ?? "";
      const idx = Math.max(0, STEP_KEYS.indexOf(key as never));
      setStep((current) => {
        const target = allowedStep(idx, d);
        return target === current ? current : target;
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [d]);

  const go = (n: number) => setStep(n);

  const toCheckout = () => {
    window.location.href = "/start/checkout";
  };

  const next = async () => {
    track("onboarding_step_completed", {
      step: step + 1,
      key: STEP_KEYS[step] || "intro",
    });
    if (step === 3) {
      const err = validateCompanyName(d.name);
      if (err) {
        setNameErr(err);
        return;
      }
      persist(d, true);
      go(4);
      confetti();
      toast("🎉 You're onboarded! Here's what happens next.");
      return;
    }
    if (step === 4) {
      persist(d, true);
      if (account.loggedIn && !account.google) {
        toCheckout();
        return;
      }
      go(5);
      return;
    }
    if (step === 5) {
      setBusy(true);
      setFormErr("");
      setExists(false);
      persist(d, true);
      const res = google
        ? await updateNamesAction({ first: d.first, last: d.last })
        : account.loggedIn
          ? ({ ok: true } as const)
          : await createAccountAction({
              first: d.first,
              last: d.last,
              email,
              password: pw,
            });
      if (res.ok) {
        if (!account.loggedIn) track("account_created", { method: "email" });
        toCheckout();
        return;
      }
      setBusy(false);
      setExists(Boolean(res.exists));
      setFormErr(res.error);
      return;
    }
    go(step + 1);
  };

  const back = () => {
    if (step === 0) window.location.href = "/pricing";
    else go(step - 1);
  };

  /* ---------- account form checks (live) ---------- */
  const emailBad = Boolean(email) && !isValidEmail(email);
  const mismatch = Boolean(pw2) && pw !== pw2;
  const score = passwordScore(pw);
  const accountReady = google
    ? Boolean(d.first.trim() && d.last.trim())
    : account.loggedIn
      ? true
      : Boolean(
          d.first.trim() &&
          d.last.trim() &&
          isValidEmail(email) &&
          passwordMeetsRules(pw) &&
          pw === pw2,
        );

  const actions = (
    opts: { disabled?: boolean; label?: string; id?: string } = {},
  ) => (
    <div className="po-actions">
      <button
        className="po-btn po-btn-light"
        disabled={opts.disabled || busy}
        id={opts.id}
        onClick={() => void next()}
        type="button"
      >
        {busy ? (
          <>
            <Spinner />
            Creating account…
          </>
        ) : (
          (opts.label ?? "Continue")
        )}
      </button>
      <button className="po-back" onClick={back} type="button">
        Back
      </button>
    </div>
  );

  const founderEmail = google || account.loggedIn ? account.email : email;
  let left: React.ReactNode = null;
  let right: React.ReactNode = (
    <BuildPanel draft={d} email={founderEmail} step={step} />
  );

  if (step === 0) {
    left = (
      <>
        <h1 ref={heading} tabIndex={-1}>
          Start your US company
        </h1>
        <p className="po-lead">
          We form your company and handle every filing: the paperwork, the state
          and the IRS. You answer a few questions; we build your setup
          checklist.
        </p>
        <p style={{ color: "var(--p-body)" }}>
          Founders from many countries form their US company with us.
        </p>
        <div className="po-actions" style={{ justifyItems: "start" }}>
          <button
            className="po-btn po-btn-light"
            onClick={() => void next()}
            type="button"
          >
            Get started
          </button>
        </div>
        <p className="po-terms">
          By continuing, you agree to our{" "}
          <a href="/terms">Terms &amp; Conditions</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
        <p className="po-terms">
          Already started?{" "}
          <a href="/login?next=%2Fstart">Pick up where you left off</a>
        </p>
      </>
    );
    right = (
      <div className="po-next-list po-fade">
        <div className="po-nx">
          <h4>
            <i>①</i>Tell us about your business
          </h4>
          <p>Industry, state and company name. About 2 minutes.</p>
        </div>
        <div className="po-nx">
          <h4>
            <i>②</i>Create your account
          </h4>
          <p>
            {googleOn
              ? "Continue with Google or email."
              : "Continue with your email."}
          </p>
        </div>
        <div className="po-nx">
          <h4>
            <i>③</i>Pay{" "}
            {d.plan === "one"
              ? d.billing === "once"
                ? usd(catalog.one.onceCents)
                : usd(catalog.one.monthlyCents)
              : usd(catalog.start.priceCents)}{" "}
            and we start
          </h4>
          <p>Secure checkout in USD or INR.</p>
        </div>
      </div>
    );
  } else if (step === 1) {
    left = (
      <>
        <h1 ref={heading} tabIndex={-1}>
          What are you building?
        </h1>
        <p className="po-lead">
          Your industry changes which filings and structures make sense.
          We&apos;ll tailor a recommended setup around it.
        </p>
        <div className="po-fld">
          <label htmlFor="ind">What industry are you in?</label>
          <select
            aria-describedby="ind-help"
            className="po-inp"
            id="ind"
            onChange={(e) =>
              update(
                {
                  industry: e.target.value,
                  ...(e.target.value !== "Other" ? { other: "" } : {}),
                },
                true,
              )
            }
            value={d.industry}
          >
            <option value="">Select an option</option>
            {industries.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
          <div className="po-help" id="ind-help">
            This helps us recommend the right structure and filings for your
            industry.
          </div>
        </div>
        {d.industry === "Other" ? (
          <div className="po-fld po-fade">
            <label htmlFor="oth">
              What type of business is it? <em>(Optional)</em>
            </label>
            <input
              className="po-inp"
              id="oth"
              maxLength={120}
              onChange={(e) => update({ other: e.target.value })}
              placeholder="e.g. B2B software, restaurant, manufacturing"
              value={d.other}
            />
          </div>
        ) : null}
        {actions({ disabled: !d.industry })}
      </>
    );
  } else if (step === 2) {
    left = (
      <>
        <h1 ref={heading} tabIndex={-1}>
          Where should we form your company?
        </h1>
        <p className="po-lead">
          Your state affects your taxes, fees and how investors see you.
          Here&apos;s how the common choices compare:
        </p>
        <div className="po-lab" id="state-q">
          Which state would you like to incorporate in?
        </div>
        <div aria-labelledby="state-q" role="group">
          {formations.length === 0 ? (
            <p>
              No state is open for new companies right now. Please contact us.
            </p>
          ) : null}
          {FORMATION_OPTIONS.filter((s) => formations.includes(s.id)).map(
            (s) => (
              <button
                aria-pressed={d.formation === s.id}
                className={`po-opt${d.formation === s.id ? " po-on" : ""}`}
                key={s.id}
                onClick={() => {
                  const prev = formationOption(d.formation);
                  update(
                    {
                      formation: s.id,
                      ...(prev && prev.entityType !== s.entityType
                        ? { ending: "" }
                        : {}),
                    },
                    true,
                  );
                }}
                type="button"
              >
                {s.tag ? <span className="po-tagp">{s.tag}</span> : null}
                <b>
                  {s.stateLabel} · {s.entityLabel}
                </b>
                <small>{s.description}</small>
              </button>
            ),
          )}
        </div>
        {actions({ disabled: !d.formation })}
      </>
    );
  } else if (step === 3 && formation) {
    const ends = ENTITY_ENDINGS[formation.entityType];
    left = (
      <>
        <h1 ref={heading} tabIndex={-1}>
          What would you like to call your company?
        </h1>
        <p className="po-lead">
          This is the name on your formation documents. You can change it later.
        </p>
        <div className="po-row2">
          <div className="po-fld">
            <label htmlFor="cname">
              Company name <em>(Optional)</em>
            </label>
            <input
              aria-describedby="nameErr name-help"
              aria-invalid={Boolean(nameErr)}
              className={`po-inp${nameErr ? " po-err" : ""}`}
              id="cname"
              maxLength={80}
              onChange={(e) => {
                setNameErr("");
                update({ name: e.target.value });
              }}
              placeholder="Your company name"
              value={d.name}
            />
          </div>
          <div className="po-fld">
            <label htmlFor="cend">
              Entity ending <em>(Optional)</em>
            </label>
            <select
              className="po-inp"
              id="cend"
              onChange={(e) => update({ ending: e.target.value }, true)}
              value={d.ending}
            >
              <option value="">Select an option</option>
              {ends.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="po-help" id="name-help" style={{ marginTop: -6 }}>
          We&apos;ll check your name before filing. It&apos;s optional at this
          stage. If you&apos;re still deciding, you can skip and decide later.
        </div>
        <div aria-live="polite" className="po-errt" id="nameErr">
          {nameErr}
        </div>
        <div className="po-tips">
          <b>Helpful tips when choosing a name:</b>
          <ul>
            <li>At least 3 characters</li>
            <li>
              Leave off &quot;LLC&quot; or &quot;Inc.&quot; — that&apos;s what
              the entity ending is for
            </li>
            <li>
              It has to be clearly different from names already registered
            </li>
            <li>
              The state makes the final call, so availability isn&apos;t
              guaranteed until filing
            </li>
          </ul>
        </div>
        {actions({ id: "nameNext" })}
      </>
    );
  } else if (step === 4 && formation) {
    left = (
      <>
        <div style={{ textAlign: "center" }}>
          <div
            aria-hidden="true"
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              margin: "0 auto 14px",
              display: "grid",
              placeItems: "center",
              background: "rgba(232,121,249,.18)",
              color: "#F0ABFC",
              fontSize: 20,
            }}
          >
            ♥
          </div>
          <h1 ref={heading} tabIndex={-1}>
            Here&apos;s what happens next
          </h1>
          <p className="po-lead">
            The full path to forming your company, and what you can get ready
            while we set things up.
          </p>
        </div>
        <div className="po-chk">
          <span className="po-ic">
            <Icon.check size={13} width={3.4} />
          </span>
          <div>
            <b>Onboarding complete</b>
            <p style={{ color: "var(--p-mu)", fontSize: 13.5 }}>
              You told us about you and the company you&apos;re building.
              We&apos;ll get you on the right path.
            </p>
          </div>
        </div>
        <details className="po-review" open>
          <summary>
            Review details <span aria-hidden="true">▾</span>
          </summary>
          <dl>
            <dt>Company name</dt>
            <dd>
              {d.name.trim() ? (
                `${d.name.trim()} ${d.ending}`.trim()
              ) : (
                <span style={{ color: "var(--p-mu)" }}>Decide later</span>
              )}
            </dd>
            <dt>Industry</dt>
            <dd>
              {d.industry}
              {d.industry === "Other" && d.other ? ` · ${d.other}` : ""}
            </dd>
            <dt>Incorporation state</dt>
            <dd>
              {formation.stateLabel} · {formation.entityLabel}
            </dd>
            <dt>Plan</dt>
            <dd>
              {d.plan === "one" ? "Bizz2US One" : "Start"}
              {d.plan === "one"
                ? d.billing === "once"
                  ? " · Pay once"
                  : " · Monthly"
                : ""}
            </dd>
          </dl>
          <div style={{ padding: "0 16px 14px" }}>
            <button
              className="po-back"
              onClick={() => go(1)}
              style={{ width: "100%", border: "1px solid var(--p-line)" }}
              type="button"
            >
              ✎ Edit
            </button>
          </div>
        </details>
        <div className="po-next-list po-next-inline po-fade">
          <div style={{ color: "var(--p-tx)", font: "700 17px var(--p-h)" }}>
            What comes next
          </div>
          <div className="po-nx">
            <h4>
              <i aria-hidden="true">📄</i>Company information
            </h4>
            <p>
              Provide more details about your new business so we can prepare
              your formation documents.
            </p>
          </div>
          <div className="po-nx">
            <h4>
              <i aria-hidden="true">📮</i>Registered agent &amp; address
              essentials
            </h4>
            <p>
              Every US company needs a registered agent and a business address
              for state and legal mail. We make it easy for you.
            </p>
            <ul>
              <li>
                Registered agent —{" "}
                {usd(catalog.registeredAgent.yearlyPerStateCents)}/yr per state,
                required by law, with automated annual reports and reminders
              </li>
              <li>
                Mailroom — from {usd(catalog.mailroom.basic.monthlyCents)}
                /mo (optional)
              </li>
            </ul>
            <button
              className="po-why"
              onClick={() =>
                toast(
                  "US law: every company must keep a registered agent in its formation state to receive legal and state notices.",
                )
              }
              type="button"
            >
              Why do I need these?
            </button>
          </div>
          <div className="po-nx">
            <h4>
              <i aria-hidden="true">🏛️</i>State formation &amp; EIN
            </h4>
            <p>
              Once you&apos;re set, your filing goes to the state, then to the
              IRS for your EIN, the tax ID you need to open a bank account and
              run payroll.
            </p>
          </div>
        </div>
        {actions()}
      </>
    );
  } else if (step === 5) {
    const signedInOther = account.loggedIn && !google;
    left = (
      <>
        <div style={{ textAlign: "center" }}>
          <h1 ref={heading} tabIndex={-1}>
            Finish your account setup
          </h1>
          <p className="po-lead">
            Confirm your email address and set a password for your new Bizz2US
            account.
          </p>
        </div>
        {google || signedInOther ? (
          <div className="po-gdone po-fade">
            <div className="po-av" aria-hidden="true">
              {(d.first[0] || account.email[0] || "G").toUpperCase()}
            </div>
            <div style={{ flex: 1 }}>
              <b style={{ color: "var(--p-tx)" }}>
                {google ? "Signed in with Google" : "Signed in"}
              </b>
              <div style={{ color: "var(--p-mu)", fontSize: 13 }}>
                {account.email}
                {google ? " · no password needed" : ""}
              </div>
            </div>
          </div>
        ) : googleOn ? (
          <>
            <form action={googleStartAction}>
              <button className="po-gbtn" type="submit">
                <Icon.google />
                Continue with Google
              </button>
            </form>
            <div className="po-or">or continue with email</div>
          </>
        ) : null}
        {signedInOther ? null : (
          <>
            <div className="po-lab" style={{ marginTop: google ? 18 : 0 }}>
              Full name
            </div>
            <div className="po-row2">
              <div className="po-fld">
                <label htmlFor="fn">First name</label>
                <input
                  autoComplete="given-name"
                  className="po-inp"
                  id="fn"
                  maxLength={60}
                  onChange={(e) => update({ first: e.target.value })}
                  placeholder="Sam"
                  value={d.first}
                />
              </div>
              <div className="po-fld">
                <label htmlFor="ln">Last name</label>
                <input
                  autoComplete="family-name"
                  className="po-inp"
                  id="ln"
                  maxLength={60}
                  onChange={(e) => update({ last: e.target.value })}
                  placeholder="Smith"
                  value={d.last}
                />
              </div>
            </div>
          </>
        )}
        {google || signedInOther ? null : (
          <>
            <div className="po-lab">Email confirmation</div>
            <div className="po-fld">
              <label htmlFor="em">Email</label>
              <input
                aria-describedby="emErr em-help"
                aria-invalid={emailBad}
                autoComplete="email"
                className={`po-inp${emailBad ? " po-err" : ""}`}
                id="em"
                maxLength={254}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setExists(false);
                }}
                placeholder="your@email.com"
                type="email"
                value={email}
              />
              <div aria-live="polite" className="po-errt" id="emErr">
                {emailBad ? "Enter a valid email address" : ""}
              </div>
              <div className="po-help" id="em-help">
                We&apos;ll send you a verification link to confirm this email.
              </div>
            </div>
            <div className="po-lab" style={{ marginTop: 6 }}>
              Create password
            </div>
            <div className="po-row2">
              <div className="po-fld">
                <label htmlFor="pw">Password</label>
                <div className="po-pw">
                  <input
                    aria-describedby="pw-rules"
                    autoComplete="new-password"
                    className="po-inp"
                    id="pw"
                    maxLength={128}
                    onChange={(e) => setPw(e.target.value)}
                    placeholder="Create new password"
                    type={show1 ? "text" : "password"}
                    value={pw}
                  />
                  <button
                    aria-label={show1 ? "Hide password" : "Show password"}
                    aria-pressed={show1}
                    className="po-eye"
                    onClick={() => setShow1(!show1)}
                    type="button"
                  >
                    {show1 ? <Icon.eyeoff /> : <Icon.eye />}
                  </button>
                </div>
              </div>
              <div className="po-fld">
                <label htmlFor="pw2">Confirm password</label>
                <div className="po-pw">
                  <input
                    aria-describedby="pwErr"
                    aria-invalid={mismatch}
                    autoComplete="new-password"
                    className={`po-inp${mismatch ? " po-err" : ""}`}
                    id="pw2"
                    maxLength={128}
                    onChange={(e) => setPw2(e.target.value)}
                    placeholder="Retype password"
                    type={show2 ? "text" : "password"}
                    value={pw2}
                  />
                  <button
                    aria-label={show2 ? "Hide password" : "Show password"}
                    aria-pressed={show2}
                    className="po-eye"
                    onClick={() => setShow2(!show2)}
                    type="button"
                  >
                    {show2 ? <Icon.eyeoff /> : <Icon.eye />}
                  </button>
                </div>
                <div aria-live="polite" className="po-errt" id="pwErr">
                  {mismatch ? "Passwords do not match" : ""}
                </div>
              </div>
            </div>
            <button
              className="po-suggest"
              onClick={() => {
                const p = generateStrongPassword();
                setPw(p);
                setPw2(p);
                setShow1(true);
                setShow2(true);
                toast(
                  "Strong password filled in both fields. Save it in your password manager.",
                );
              }}
              type="button"
            >
              ✨ Suggest a strong password
            </button>
            <div className="po-meter" aria-hidden="true">
              <i
                style={{
                  width: `${Math.min(100, (score / 6) * 100)}%`,
                  background:
                    score < 3 ? "#F87171" : score < 5 ? "#FBBF24" : "#34D399",
                }}
              />
            </div>
            <div className="po-lab" style={{ marginTop: 12, fontSize: 13 }}>
              Password should contain:
            </div>
            <ul className="po-rules" id="pw-rules">
              {PASSWORD_RULES.map((r) => {
                const ok = r.test(pw);
                return (
                  <li className={ok ? "po-ok" : ""} key={r.label}>
                    <i aria-hidden="true">{ok ? "✓" : ""}</i>
                    {r.label}
                    <span className="po-sr">{ok ? " (done)" : ""}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {formErr ? (
          <p aria-live="assertive" className="po-errt" role="alert">
            {exists ? (
              <>
                You already have an account ·{" "}
                <a
                  href="/login?next=%2Fstart%2Fcheckout"
                  style={{ color: "var(--p-acc)", fontWeight: 600 }}
                >
                  Log in
                </a>
                . Your answers are saved.
              </>
            ) : (
              formErr
            )}
          </p>
        ) : null}
        <p className="po-terms">
          By continuing, you agree to our{" "}
          <a href="/terms">Terms &amp; Conditions</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
        {actions({ disabled: !accountReady, label: "Done", id: "accDone" })}
      </>
    );
  }

  return (
    <div className={`po-ob${step >= 1 ? " po-ob2" : ""}`}>
      {step >= 1 ? (
        <Stepper
          draft={d}
          email={founderEmail}
          onJump={(n) => {
            if (n < step) setStep(allowedStep(n, d));
          }}
          step={step}
        />
      ) : null}
      <div className="po-ob-l">
        <div className="po-inner po-fade" key={step}>
          {left}
        </div>
      </div>
      <div className="po-ob-r">{right}</div>
      {toastNode}
    </div>
  );
}
