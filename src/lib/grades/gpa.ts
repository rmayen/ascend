import type { ScaleEntry } from "./types";

export interface GpaCourseInput {
  id: string;
  credits: number;
  // Final recorded letter if one exists, otherwise the computed letter for an
  // in-progress course (the UI labels in-progress GPA as an estimate).
  letter: string | null;
  countsTowardGpa: boolean; // false for pass/fail or audited courses
  scale: ScaleEntry[]; // the scale the course is graded on
}

export interface TransferCreditInput {
  id: string;
  credits: number;
  countsTowardGpa: boolean;
  gpaPoints: number | null; // per-credit points, only used when counted
}

export interface GpaResult {
  gpa: number | null; // null when no GPA-bearing credits exist
  qualityPoints: number;
  gpaCredits: number; // credits that carry GPA weight
  earnedCredits: number; // credits earned toward the degree
  attemptedCredits: number;
}

// Letters that earn credit without carrying GPA weight (pass/fail systems).
const PASSING_NON_GPA = new Set(["P", "S", "CR"]);

/** Per-credit points for a letter on a given scale, or null if unknown. */
export function pointsForLetter(
  letter: string,
  scale: ScaleEntry[]
): number | null {
  const entry = scale.find(
    (e) => e.letter.toUpperCase() === letter.toUpperCase()
  );
  return entry ? entry.gpaPoints : null;
}

/**
 * GPA over a set of courses. Courses without a letter are skipped (still in
 * progress and ungraded). A letter that is not on the course's scale is also
 * skipped rather than guessed. Credits are "earned" when the grade carries
 * points above zero, or is a recognized passing non-GPA letter.
 */
export function computeGpa(courses: GpaCourseInput[]): GpaResult {
  let qualityPoints = 0;
  let gpaCredits = 0;
  let earnedCredits = 0;
  let attemptedCredits = 0;

  for (const course of courses) {
    if (course.letter === null) continue;
    attemptedCredits += course.credits;

    if (!course.countsTowardGpa) {
      if (PASSING_NON_GPA.has(course.letter.toUpperCase())) {
        earnedCredits += course.credits;
      }
      continue;
    }

    const points = pointsForLetter(course.letter, course.scale);
    if (points === null) continue;

    qualityPoints += points * course.credits;
    gpaCredits += course.credits;
    if (points > 0) earnedCredits += course.credits;
  }

  return {
    gpa: gpaCredits > 0 ? qualityPoints / gpaCredits : null,
    qualityPoints,
    gpaCredits,
    earnedCredits,
    attemptedCredits,
  };
}

/**
 * Cumulative GPA including transfer credit. Transfer credits add earned
 * credits, and affect the GPA only when the record explicitly says they count
 * and provides per-credit points; the common policy of "credits transfer,
 * grades do not" is the default elsewhere in the app.
 */
export function computeCumulative(
  courses: GpaCourseInput[],
  transfers: TransferCreditInput[]
): GpaResult {
  const base = computeGpa(courses);

  let qualityPoints = base.qualityPoints;
  let gpaCredits = base.gpaCredits;
  let earnedCredits = base.earnedCredits;
  let attemptedCredits = base.attemptedCredits;

  for (const t of transfers) {
    earnedCredits += t.credits;
    attemptedCredits += t.credits;
    if (t.countsTowardGpa && t.gpaPoints !== null) {
      qualityPoints += t.gpaPoints * t.credits;
      gpaCredits += t.credits;
    }
  }

  return {
    gpa: gpaCredits > 0 ? qualityPoints / gpaCredits : null,
    qualityPoints,
    gpaCredits,
    earnedCredits,
    attemptedCredits,
  };
}

/** Display rounding for GPA values: half-up to two decimals. */
export function formatGpa(gpa: number | null): string {
  if (gpa === null) return "—";
  return (Math.floor(gpa * 100 + 0.5 + 1e-9) / 100).toFixed(2);
}
