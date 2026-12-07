/* Icons copied from the pricing/onboarding prototype. */

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const Icon = {
  check: (props: { size?: number; width?: number }) => (
    <svg
      aria-hidden="true"
      height={props.size}
      viewBox="0 0 24 24"
      width={props.size}
      {...stroke}
      strokeWidth={props.width ?? 3}
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
  ),
  arrow: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2.4}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  eye: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  eyeoff: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.3 6.3A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.7-1.8M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  ),
  bolt: () => (
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
    </svg>
  ),
  cube: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <path d="M12 2l9 5v10l-9 5-9-5V7z" />
      <path d="M3 7l9 5 9-5M12 12v10" />
    </svg>
  ),
  mail: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <rect height="14" rx="2" width="18" x="3" y="5" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  shield: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  calc: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <rect height="20" rx="2" width="14" x="5" y="2" />
      <path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h8" />
    </svg>
  ),
  tax: () => (
    <svg aria-hidden="true" viewBox="0 0 24 24" {...stroke} strokeWidth={2}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M9 15l6-6M9.5 9.5h.01M14.5 14.5h.01" />
    </svg>
  ),
  google: () => (
    <svg aria-hidden="true" viewBox="0 0 48 48">
      <path
        d="M43.6 20H24v8h11.3C33.7 33.1 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-4z"
        fill="#FFC107"
      />
      <path
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
        fill="#FF3D00"
      />
      <path
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-2.9-11.3-7l-6.5 5C9.5 39.6 16.2 44 24 44z"
        fill="#4CAF50"
      />
      <path
        d="M43.6 20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C41 35.5 44 30.2 44 24c0-1.3-.1-2.7-.4-4z"
        fill="#1976D2"
      />
    </svg>
  ),
};
