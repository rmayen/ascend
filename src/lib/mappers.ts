import type {
  Assignment,
  Category,
  Course,
  GradingScale,
  GradingScaleEntry,
} from "@prisma/client";
import type { AssignmentInput, CategoryInput, ScaleEntry } from "@/lib/grades";
import { DEFAULT_SCALE } from "@/lib/grades";

export type CourseWithGrades = Course & {
  categories: (Category & { assignments: Assignment[] })[];
  gradingScale: (GradingScale & { entries: GradingScaleEntry[] }) | null;
};

export function toAssignmentInput(a: Assignment): AssignmentInput {
  return {
    id: a.id,
    name: a.name,
    pointsEarned: a.pointsEarned,
    pointsPossible: a.pointsPossible,
    isExtraCredit: a.isExtraCredit,
    isExcused: a.isExcused,
  };
}

export function toCategoryInputs(course: CourseWithGrades): CategoryInput[] {
  return course.categories.map((c) => ({
    id: c.id,
    name: c.name,
    weight: c.weight,
    dropLowest: c.dropLowest,
    isFinalExam: c.isFinalExam,
    assignments: c.assignments.map(toAssignmentInput),
  }));
}

export function toScaleEntries(
  scale: (GradingScale & { entries: GradingScaleEntry[] }) | null,
  fallback?: ScaleEntry[]
): ScaleEntry[] {
  if (!scale || scale.entries.length === 0) {
    return fallback ?? DEFAULT_SCALE;
  }
  return scale.entries.map((e) => ({
    letter: e.letter,
    minPercent: e.minPercent,
    gpaPoints: e.gpaPoints,
  }));
}
