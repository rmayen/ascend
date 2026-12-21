import type { CategoryInput, CourseGradeResult, MissingPolicy } from "./types";
import { computeCourseGrade } from "./weighted";

/**
 * What-if projection: recompute the course grade with hypothetical scores
 * substituted for specific assignments (graded or not). Overrides map
 * assignment id to hypothetical points earned; an override of null returns an
 * assignment to "ungraded".
 *
 * The original inputs are not mutated.
 */
export function projectGrade(
  categories: CategoryInput[],
  missingPolicy: MissingPolicy,
  overrides: Record<string, number | null>
): CourseGradeResult {
  const projected = categories.map((c) => ({
    ...c,
    assignments: c.assignments.map((a) =>
      a.id in overrides ? { ...a, pointsEarned: overrides[a.id] } : a
    ),
  }));
  return computeCourseGrade(projected, missingPolicy);
}
