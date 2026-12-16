/** A US EIN is nine digits, written NN-NNNNNNN. Returns that form, or null when it is not one. */
export function formatEin(input: string): string | null {
  const match = /^(\d{2})-?(\d{7})$/.exec(input.trim());
  return match ? `${match[1]}-${match[2]}` : null;
}
