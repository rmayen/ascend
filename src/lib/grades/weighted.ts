import type {
  AssignmentInput,
  CategoryInput,
  CategoryResult,
  CourseGradeResult,
  MissingPolicy,
} from "./types";

/**
 * Score a single category.
 *
 * Rules, in order:
 * - Excused assignments are removed entirely.
 * - Ungraded extra credit is always ignored (it can only help, so a missing
 *   score never counts against the student, regardless of policy).
 * - Ungraded regular assignments are ignored under EXCLUDED, or treated as
 *   zero earned points under ZERO.
 * - dropLowest removes the n regular assignments with the lowest
 *   earned/possible ratio. Extra credit is never dropped. Under ZERO, a
 *   missing assignment counted as zero can be the one dropped.
 * - Extra credit adds earned points to the numerator without adding possible
 *   points to the denominator, so a category (and course) can exceed 100%.
 *   The result is deliberately not capped.
 */
export function scoreCategory(
  category: CategoryInput,
  missingPolicy: MissingPolicy
): CategoryResult {
  const active = category.assignments.filter((a) => !a.isExcused);

  const regular: AssignmentInput[] = [];
  const extraCredit: AssignmentInput[] = [];
  for (const a of active) {
    if (a.isExtraCredit) {
      if (a.pointsEarned !== null) extraCredit.push(a);
    } else if (a.pointsEarned !== null || missingPolicy === "ZERO") {
      regular.push(a);
    }
  }

  // Effective earned points once the missing policy is applied.
  const earnedOf = (a: AssignmentInput) => a.pointsEarned ?? 0;
  const ratioOf = (a: AssignmentInput) =>
    a.pointsPossible > 0 ? earnedOf(a) / a.pointsPossible : 0;

  const sorted = [...regular].sort((a, b) => ratioOf(a) - ratioOf(b));
  const dropCount = Math.min(
    Math.max(0, Math.floor(category.dropLowest)),
    // Never drop everything: keep at least one regular assignment.
    Math.max(0, sorted.length - 1)
  );
  const dropped = sorted.slice(0, dropCount);
  const kept = sorted.slice(dropCount);

  let earned = 0;
  let possible = 0;
  for (const a of kept) {
    earned += earnedOf(a);
    possible += a.pointsPossible;
  }
  for (const a of extraCredit) {
    earned += earnedOf(a);
  }

  return {
    categoryId: category.id,
    name: category.name,
    weight: category.weight,
    percent: possible > 0 ? (100 * earned) / possible : null,
    earned,
    possible,
    droppedAssignmentIds: dropped.map((a) => a.id),
    countedAssignmentIds: [...kept, ...extraCredit].map((a) => a.id),
  };
}

/**
 * Weighted course grade.
 *
 * Categories without gradable data are excluded and the remaining weights are
 * renormalized, so early in a semester the grade reflects only what has been
 * graded. Weights do not have to sum to 100; they are treated as relative
 * shares (the UI warns when they do not sum to 100).
 */
export function computeCourseGrade(
  categories: CategoryInput[],
  missingPolicy: MissingPolicy
): CourseGradeResult {
  const results = categories.map((c) => scoreCategory(c, missingPolicy));

  let weighted = 0;
  let activeWeight = 0;
  let totalWeight = 0;
  for (const r of results) {
    totalWeight += r.weight;
    if (r.percent !== null && r.weight > 0) {
      weighted += r.percent * r.weight;
      activeWeight += r.weight;
    }
  }

  return {
    percent: activeWeight > 0 ? weighted / activeWeight : null,
    categories: results,
    activeWeight,
    totalWeight,
  };
}
