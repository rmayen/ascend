import type { RoundingRule, ScaleEntry } from "./types";

/**
 * Round a percentage according to the course's rounding rule. Rounding is a
 * course setting, not a university policy: instructors differ, so the rule is
 * explicit and defaults to NONE.
 *
 * Half-up rounding uses a small epsilon so values like 89.4999999999 produced
 * by floating point arithmetic on an exact 89.5 still round up.
 */
export function roundPercent(percent: number, rule: RoundingRule): number {
  switch (rule) {
    case "NONE":
      return percent;
    case "HALF_UP_WHOLE":
      return Math.floor(percent + 0.5 + 1e-9);
    case "HALF_UP_TENTH":
      return Math.floor(percent * 10 + 0.5 + 1e-9) / 10;
  }
}

/** Entries sorted by minPercent descending, the order lookups expect. */
export function sortScale(entries: ScaleEntry[]): ScaleEntry[] {
  return [...entries].sort((a, b) => b.minPercent - a.minPercent);
}

/**
 * Map a (already rounded) percentage to a scale entry. Returns the entry with
 * the highest minPercent that the percentage meets, or the lowest entry when
 * the percentage is below every cutoff.
 */
export function letterFor(
  percent: number,
  entries: ScaleEntry[]
): ScaleEntry | null {
  if (entries.length === 0) return null;
  const sorted = sortScale(entries);
  for (const entry of sorted) {
    if (percent >= entry.minPercent) return entry;
  }
  return sorted[sorted.length - 1];
}

/** Convenience: round, then look up the letter. */
export function gradeLetter(
  percent: number,
  entries: ScaleEntry[],
  rounding: RoundingRule
): ScaleEntry | null {
  return letterFor(roundPercent(percent, rounding), entries);
}

/**
 * A common 10-point scale with plus/minus steps. This is only the built-in
 * default for new data; it is fully editable and does not claim to be any
 * university's official policy.
 */
export const DEFAULT_SCALE: ScaleEntry[] = [
  { letter: "A", minPercent: 90, gpaPoints: 4.0 },
  { letter: "B", minPercent: 80, gpaPoints: 3.0 },
  { letter: "C", minPercent: 70, gpaPoints: 2.0 },
  { letter: "D", minPercent: 60, gpaPoints: 1.0 },
  { letter: "F", minPercent: 0, gpaPoints: 0.0 },
];
