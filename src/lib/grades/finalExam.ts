import type { CategoryInput, MissingPolicy, ScaleEntry } from "./types";
import { scoreCategory } from "./weighted";
import { sortScale } from "./scale";

export interface FinalExamRequirement {
  targetPercent: number;
  // Percent needed on the final exam category, on the same 0-100 scale.
  // May be negative (target already secured) or above 100 (not achievable
  // without extra credit). null when it cannot be computed.
  requiredPercent: number | null;
  achievable: boolean; // requiredPercent <= 100
  alreadySecured: boolean; // requiredPercent <= 0
  finalWeightShare: number | null; // effective weight of the final, 0-1
  currentOtherPercent: number | null; // weighted grade over non-final categories
}

/**
 * How much is needed on the final exam to reach a target course percentage.
 *
 * The calculation treats the final exam category as entirely ungraded (any
 * scores already in it are ignored; the UI points this out when they exist).
 * Non-final categories that have no graded work yet are excluded and the
 * weights are renormalized across the categories with data plus the final,
 * matching how computeCourseGrade will treat the course once the final is in.
 *
 * Solving target = other * (1 - w) + required * w for required, where w is
 * the final's share of the renormalized weight.
 */
export function requiredFinalScore(
  categories: CategoryInput[],
  missingPolicy: MissingPolicy,
  targetPercent: number
): FinalExamRequirement {
  const finals = categories.filter((c) => c.isFinalExam);
  const others = categories.filter((c) => !c.isFinalExam);

  const finalWeight = finals.reduce((sum, c) => sum + c.weight, 0);

  let otherWeighted = 0;
  let otherActiveWeight = 0;
  for (const c of others) {
    const r = scoreCategory(c, missingPolicy);
    if (r.percent !== null && r.weight > 0) {
      otherWeighted += r.percent * r.weight;
      otherActiveWeight += r.weight;
    }
  }

  const denom = otherActiveWeight + finalWeight;
  if (finalWeight <= 0 || denom <= 0) {
    return {
      targetPercent,
      requiredPercent: null,
      achievable: false,
      alreadySecured: false,
      finalWeightShare: null,
      currentOtherPercent:
        otherActiveWeight > 0 ? otherWeighted / otherActiveWeight : null,
    };
  }

  const w = finalWeight / denom;
  const other = otherActiveWeight > 0 ? otherWeighted / otherActiveWeight : 0;
  // With no other graded work, the final is the whole grade (w = 1) and the
  // required score is simply the target.
  const required = (targetPercent - other * (1 - w)) / w;

  return {
    targetPercent,
    requiredPercent: required,
    achievable: required <= 100,
    alreadySecured: required <= 0,
    finalWeightShare: w,
    currentOtherPercent: otherActiveWeight > 0 ? other : null,
  };
}

/** Required final score for every letter cutoff on a scale. */
export function requiredFinalScorePerLetter(
  categories: CategoryInput[],
  missingPolicy: MissingPolicy,
  scale: ScaleEntry[]
): { entry: ScaleEntry; requirement: FinalExamRequirement }[] {
  return sortScale(scale)
    .filter((entry) => entry.minPercent > 0)
    .map((entry) => ({
      entry,
      requirement: requiredFinalScore(categories, missingPolicy, entry.minPercent),
    }));
}
