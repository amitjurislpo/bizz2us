"use client";

import { formationOption, type OnboardingDraftData } from "@juris/core/client";

/** Live certificate preview from the prototype. Decorative: the form holds the real values. */
export function Certificate({
  draft,
  email,
}: {
  draft: OnboardingDraftData;
  email: string;
}) {
  const st = formationOption(draft.formation);
  const isC = st?.entityType === "CCORP";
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
  return (
    <div
      aria-label="Preview of your formation certificate"
      className="po-cert"
      role="img"
    >
      <h4>
        {st
          ? isC
            ? "Certificate of Incorporation"
            : "Certificate of Formation"
          : "Certificate of Incorporation"}
      </h4>
      <div className="po-cs">
        {st ? `In the State of ${st.stateLabel}` : "Select a state"}
      </div>
      <div className="po-cg">
        <div>
          <small>Company name</small>
          <b className={name ? "" : "po-ph"}>{name || "Enter name"}</b>
        </div>
        <div>
          <small>Company type</small>
          <b className={st ? "" : "po-ph"}>
            {st ? st.entityLabel : "Select type"}
          </b>
        </div>
        <div>
          <small>Founder name</small>
          <b className={founder ? "" : "po-ph"} style={{ fontSize: 15 }}>
            {founder || "Your name"}
          </b>
        </div>
        <div>
          <small>Email</small>
          <b className={email ? "" : "po-ph"} style={{ fontSize: 13 }}>
            {email || "Add email"}
          </b>
        </div>
        <div>
          <small>Industry</small>
          <b className={industry ? "" : "po-ph"} style={{ fontSize: 14 }}>
            {industry || "Select industry"}
          </b>
        </div>
      </div>
      <div className={`po-seal${st ? " po-on" : ""}`}>
        <span>
          STATE OF
          <br />
          {st ? st.stateLabel.toUpperCase() : ""}
          <br />★ SEAL ★
        </span>
      </div>
      <div className="po-sign">
        <svg aria-hidden="true" viewBox="0 0 90 44">
          <path
            d="M4 32c10-20 18-26 20-18s-8 22 0 16 14-24 20-20-6 18 4 14 16-16 24-14 10 6 14 4"
            fill="none"
            stroke="#E0E7FF"
            strokeLinecap="round"
            strokeWidth="1.8"
          />
        </svg>
        <small>Juris Consultants USA</small>
      </div>
    </div>
  );
}
