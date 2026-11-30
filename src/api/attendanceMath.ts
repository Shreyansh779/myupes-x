/** Attendance maths (pure, so it can be unit-tested). Every subject needs 75%. */

/** Percent rounded DOWN, so 74.9 never shows as 75. */
export const pct = (present: number, total: number) => (total ? Math.floor((present * 100) / total) : 0);

/** Classes you can miss (safe) or must attend in a row (short) to stay at 75%. */
export function budget(present: number, total: number) {
  const spare = Math.floor((present * 100 - 75 * total) / 75);
  return spare >= 0 ? { safe: true, n: spare } : { safe: false, n: Math.ceil((75 * total - present * 100) / 25) };
}
