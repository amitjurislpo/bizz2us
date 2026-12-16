/** What a new admin password needs. The reset screen ticks these off; the server enforces them. */
export const PASSWORD_RULES = [
  { label: "12+ characters", test: (p: string) => p.length >= 12 },
  { label: "Capital letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Small letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "Number", test: (p: string) => /\d/.test(p) },
  { label: "Symbol (like @ # !)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

export function isStrongPassword(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}
