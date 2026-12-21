// Plain input types for the grade engine. They are intentionally decoupled
// from Prisma models so the engine can be unit tested without a database.

export type RoundingRule = "NONE" | "HALF_UP_WHOLE" | "HALF_UP_TENTH";

export type MissingPolicy = "EXCLUDED" | "ZERO";

export interface AssignmentInput {
  id: string;
  name: string;
  pointsEarned: number | null; // null = not graded yet
  pointsPossible: number;
  isExtraCredit: boolean;
  isExcused: boolean;
}

export interface CategoryInput {
  id: string;
  name: string;
  weight: number; // percent of the course grade
  dropLowest: number;
  isFinalExam: boolean;
  assignments: AssignmentInput[];
}

export interface ScaleEntry {
  letter: string;
  minPercent: number; // inclusive lower bound
  gpaPoints: number;
}

export interface CategoryResult {
  categoryId: string;
  name: string;
  weight: number;
  // null when the category has no gradable data yet
  percent: number | null;
  earned: number;
  possible: number;
  droppedAssignmentIds: string[];
  countedAssignmentIds: string[];
}

export interface CourseGradeResult {
  // null when no category has gradable data
  percent: number | null;
  categories: CategoryResult[];
  // sum of weights of categories that currently count; used to renormalize
  activeWeight: number;
  totalWeight: number;
}
