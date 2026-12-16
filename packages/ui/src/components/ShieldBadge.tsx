/** The "who this is for" badge on the sign-in screens: a shield whose tick keeps drawing. */
export function ShieldBadge({ children }: Readonly<{ children: string }>) {
  return (
    <p className="auth-tag">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3 4 6v6c0 4.5 3.4 7.8 8 9 4.6-1.2 8-4.5 8-9V6l-8-3Z" />
        <path className="auth-tick" d="m9 12 2 2 4-4" pathLength="1" />
      </svg>
      {children}
    </p>
  );
}
