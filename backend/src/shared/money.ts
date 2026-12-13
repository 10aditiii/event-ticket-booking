/**
 * Money helpers. Prices travel through the API as normal numbers (499.99)
 * but are stored and calculated as integer cents (49999), because
 * floating-point maths is imprecise (0.1 + 0.2 !== 0.3 in JavaScript).
 */

/** 499.99 → 49999 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** 49999 → 499.99 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/** Like toCents, but passes "no value" through unchanged (handy for optional filters). */
export function toCentsOrUndefined(amount: number | undefined): number | undefined {
  return amount === undefined ? undefined : toCents(amount);
}
