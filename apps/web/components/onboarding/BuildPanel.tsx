"use client";

import { formationOption, type OnboardingDraftData } from "@juris/core/client";

const FLOORS = 5;

export const STEP_LABELS = [
  "Your business",
  "State & type",
  "Company name",
  "What's next",
  "Your account",
] as const;

/** What the visitor answered for steps 1–5 (shown under each step in the stepper). */
function answers(d: OnboardingDraftData, email: string): string[] {
  const f = formationOption(d.formation);
  return [
    d.industry
      ? d.industry === "Other" && d.other
        ? d.other
        : d.industry
      : "",
    f ? `${f.stateLabel} · ${f.entityLabel}` : "",
    d.name.trim() ? `${d.name.trim()} ${d.ending}`.trim() : "Decide later",
    "Reviewed",
    email,
  ];
}

/** Horizontal stepper: the current step is highlighted, earlier steps are green (click to go back), later steps stay locked. */
export function Stepper({
  step,
  draft,
  email,
  onJump,
}: {
  step: number;
  draft: OnboardingDraftData;
  email: string;
  onJump: (n: number) => void;
}) {
  const a = answers(draft, email);
  const reached = Math.max(1, Math.min(step, FLOORS));
  return (
    <nav aria-label="Onboarding progress" className="po-hs">
      <ol>
        {STEP_LABELS.map((label, i) => {
          const n = i + 1;
          const state = n === step ? "on" : n < step ? "ok" : "lock";
          const sub =
            state === "on"
              ? "In progress"
              : state === "lock"
                ? "Locked"
                : a[i] || "Completed";
          return (
            <li key={label}>
              <button
                aria-current={state === "on" ? "step" : undefined}
                className={`po-hst po-${state}`}
                disabled={state === "lock"}
                onClick={() => onJump(n)}
                title={
                  state === "lock"
                    ? "Complete the earlier steps first"
                    : undefined
                }
                type="button"
              >
                <i aria-hidden="true">
                  {state === "ok" ? "✓" : state === "lock" ? "🔒" : n}
                </i>
                <b>{label}</b>
                <small>{sub}</small>
              </button>
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="po-hl">
        <span style={{ width: `${((reached - 1) / (FLOORS - 1)) * 100}%` }} />
      </div>
    </nav>
  );
}

/** Right side: a glowing tower that gains a floor per step, with a frosted-glass company card. */
export function BuildPanel({
  draft,
  email,
  step,
}: {
  draft: OnboardingDraftData;
  email: string;
  step: number;
}) {
  const f = formationOption(draft.formation);
  const name = draft.name.trim()
    ? `${draft.name.trim()}${draft.ending ? ` ${draft.ending}` : ""}`
    : "";
  const founder = [draft.first, draft.last]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ");
  const industry = draft.industry
    ? draft.industry === "Other" && draft.other
      ? draft.other
      : draft.industry
    : "";
  const n = Math.max(0, Math.min(step, FLOORS));
  const pct = Math.round((Math.max(0, step - 1) / FLOORS) * 100);
  const rows: [string, string, string][] = [
    ["ENTITY", f ? f.entityLabel : "", "LLC / C-Corp"],
    ["STATE", f ? f.stateLabel : "", "Your state"],
    ["INDUSTRY", industry, "Your industry"],
    ["FOUNDER", founder, "Your name"],
  ];
  return (
    <div
      aria-label="Preview of your company, built as you answer"
      className="po-bp"
      role="img"
    >
      <div className="po-bp-glow" />
      <div className="po-bp-tw">
        <div className="po-fb">
          <div className="po-fbcn" />
          <div className="po-fflrs">
            {Array.from({ length: FLOORS }, (_, i) => {
              const on = i < n;
              const top = on && i === n - 1;
              return (
                <div
                  className={`po-ffl${on ? " po-flon" : ""}${top ? " po-fltop" : ""}${on && !top ? " po-fllit" : ""}`}
                  key={i}
                >
                  {Array.from({ length: 5 }, (_, k) => (
                    <i key={k} />
                  ))}
                </div>
              );
            })}
          </div>
          <div className="po-fbase" />
        </div>
      </div>
      <div className="po-bp-gc">
        <div className="po-bp-hd">
          <span className="po-bp-lg">JC</span>
          <div>
            <small>US COMPANY · IN FORMATION</small>
            <b className={name ? "" : "po-ph"}>{name || "Your company name"}</b>
          </div>
          <span className="po-bp-pill">DRAFT</span>
        </div>
        <div className="po-bp-gr">
          {rows.map(([k, v, ph]) => (
            <div key={k}>
              <small>{k}</small>
              <b className={v ? "" : "po-ph"}>{v || ph}</b>
            </div>
          ))}
        </div>
        <div className="po-bp-ft">
          <div className="po-bp-bar">
            <i style={{ width: `${pct}%` }} />
          </div>
          <span>{pct}% complete</span>
        </div>
        <svg aria-hidden="true" className="po-bp-stamp" viewBox="0 0 100 100">
          <defs>
            <path
              d="M50 50 m-35 0 a35 35 0 1 1 70 0 a35 35 0 1 1 -70 0"
              id="po-stamp-arc"
            />
          </defs>
          <circle cx="50" cy="50" r="47" />
          <circle cx="50" cy="50" r="29" />
          <text>
            <textPath href="#po-stamp-arc" startOffset="0">
              JURIS CONSULTANTS USA ★ JURIS CONSULTANTS USA ★
            </textPath>
          </text>
          <text className="po-stamp-jc" textAnchor="middle" x="50" y="58">
            JC
          </text>
        </svg>
        <span className="po-sr">{email ? `Email ${email}` : ""}</span>
      </div>
    </div>
  );
}
