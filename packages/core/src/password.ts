/* Customer password rules (account created inside the onboarding flow). */

export interface PasswordRule {
  readonly label: string;
  readonly test: (password: string) => boolean;
  /** Optional rules raise strength but are not required. */
  readonly optional?: boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  { label: "A minimum of 10 characters", test: (p) => p.length >= 10 },
  { label: "At least 1 uppercase letter (A–Z)", test: (p) => /[A-Z]/.test(p) },
  { label: "At least 1 lowercase letter (a–z)", test: (p) => /[a-z]/.test(p) },
  { label: "At least 1 number (0–9)", test: (p) => /\d/.test(p) },
  {
    label: "A special character (!@#$…) for extra strength · optional",
    test: (p) => /[^A-Za-z0-9]/.test(p),
    optional: true,
  },
];

export const PASSWORD_MAX_LENGTH = 128;

export function passwordMeetsRules(password: string): boolean {
  return (
    password.length <= PASSWORD_MAX_LENGTH &&
    PASSWORD_RULES.filter((rule) => !rule.optional).every((rule) =>
      rule.test(password),
    )
  );
}

/** 0–6: one point per rule met plus one for 14+ characters (drives the strength bar). */
export function passwordScore(password: string): number {
  return (
    PASSWORD_RULES.filter((rule) => rule.test(password)).length +
    (password.length >= 14 ? 1 : 0)
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_RE.test(email.trim());
}

function pick(chars: string): string {
  const random = new Uint32Array(1);
  globalThis.crypto.getRandomValues(random);
  return chars[(random[0] ?? 0) % chars.length] ?? chars[0] ?? "";
}

/** 14 characters: 2 upper, 3 lower, 2 digits, 1 symbol, rest mixed, shuffled. */
export function generateStrongPassword(): string {
  const U = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const L = "abcdefghijkmnopqrstuvwxyz";
  const N = "23456789";
  const X = "!@#$%&*?";
  const chars = [pick(U), pick(U), pick(L), pick(L), pick(L), pick(N), pick(N)];
  chars.push(pick(X));
  while (chars.length < 14) chars.push(pick(U + L + N));
  for (let i = chars.length - 1; i > 0; i--) {
    const random = new Uint32Array(1);
    globalThis.crypto.getRandomValues(random);
    const j = (random[0] ?? 0) % (i + 1);
    [chars[i], chars[j]] = [chars[j] as string, chars[i] as string];
  }
  return chars.join("");
}
