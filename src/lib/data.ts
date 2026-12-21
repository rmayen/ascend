import { prisma } from "@/lib/db";
import {
  computeCourseGrade,
  computeCumulative,
  computeGpa,
  gradeLetter,
  DEFAULT_SCALE,
  type CourseGradeResult,
  type GpaCourseInput,
  type GpaResult,
  type ScaleEntry,
} from "@/lib/grades";
import {
  toCategoryInputs,
  toScaleEntries,
  type CourseWithGrades,
} from "@/lib/mappers";

export const courseInclude = {
  categories: {
    orderBy: { createdAt: "asc" as const },
    include: { assignments: { orderBy: { createdAt: "asc" as const } } },
  },
  gradingScale: { include: { entries: true } },
};

/** The app-wide default scale entries (DB default scale, else built-in). */
export async function getDefaultScaleEntries(): Promise<ScaleEntry[]> {
  const scale = await prisma.gradingScale.findFirst({
    where: { isDefault: true },
    include: { entries: true },
  });
  return toScaleEntries(scale, DEFAULT_SCALE);
}

export interface CourseSummary {
  course: CourseWithGrades;
  grade: CourseGradeResult;
  scale: ScaleEntry[];
  // Computed from the current percentage; null when nothing is graded yet.
  computedLetter: string | null;
  // What GPA math uses: the recorded final letter when present, otherwise the
  // computed letter (treated as an estimate).
  effectiveLetter: string | null;
}

export function summarizeCourse(
  course: CourseWithGrades,
  defaultScale: ScaleEntry[]
): CourseSummary {
  const scale = toScaleEntries(course.gradingScale, defaultScale);
  const grade = computeCourseGrade(toCategoryInputs(course), course.missingPolicy);
  const computedLetter =
    grade.percent !== null
      ? gradeLetter(grade.percent, scale, course.rounding)?.letter ?? null
      : null;
  return {
    course,
    grade,
    scale,
    computedLetter,
    effectiveLetter: course.finalLetter ?? computedLetter,
  };
}

export function toGpaInput(summary: CourseSummary): GpaCourseInput {
  return {
    id: summary.course.id,
    credits: summary.course.credits,
    letter: summary.effectiveLetter,
    countsTowardGpa: summary.course.countsTowardGpa,
    scale: summary.scale,
  };
}

export interface SemesterOverview {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  summaries: CourseSummary[];
  gpa: GpaResult;
  // true when any course GPA input comes from a computed (not recorded) letter
  gpaIsEstimate: boolean;
}

export async function getSemesterOverviews(): Promise<SemesterOverview[]> {
  const [semesters, defaultScale] = await Promise.all([
    prisma.semester.findMany({
      orderBy: { startDate: "desc" },
      include: { courses: { orderBy: { code: "asc" }, include: courseInclude } },
    }),
    getDefaultScaleEntries(),
  ]);

  return semesters.map((s) => {
    const summaries = s.courses.map((c) => summarizeCourse(c, defaultScale));
    return {
      id: s.id,
      name: s.name,
      startDate: s.startDate,
      endDate: s.endDate,
      summaries,
      gpa: computeGpa(summaries.map(toGpaInput)),
      gpaIsEstimate: summaries.some(
        (x) => !x.course.finalLetter && x.effectiveLetter !== null
      ),
    };
  });
}

export interface CumulativeOverview {
  cumulative: GpaResult;
  gpaIsEstimate: boolean;
  transferCreditTotal: number;
}

export async function getCumulativeOverview(
  overviews?: SemesterOverview[]
): Promise<CumulativeOverview> {
  const semesters = overviews ?? (await getSemesterOverviews());
  const transfers = await prisma.transferCredit.findMany();
  const allSummaries = semesters.flatMap((s) => s.summaries);
  return {
    cumulative: computeCumulative(
      allSummaries.map(toGpaInput),
      transfers.map((t) => ({
        id: t.id,
        credits: t.credits,
        countsTowardGpa: t.countsTowardGpa,
        gpaPoints: t.gpaPoints,
      }))
    ),
    gpaIsEstimate: semesters.some((s) => s.gpaIsEstimate),
    transferCreditTotal: transfers.reduce((sum, t) => sum + t.credits, 0),
  };
}

export interface RequirementProgress {
  id: string;
  name: string;
  description: string | null;
  requiredCredits: number;
  appliedCredits: number;
  items: { label: string; credits: number; kind: "course" | "transfer" }[];
}

/**
 * Credits applied to each requirement. A course counts once it has an earned
 * outcome (recorded letter other than F/W, or any in-progress course is shown
 * separately by the UI); to stay conservative, only courses with a recorded
 * passing letter and all transfer credits are applied.
 */
export async function getRequirementProgress(): Promise<RequirementProgress[]> {
  const requirements = await prisma.degreeRequirement.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      courses: { include: { gradingScale: { include: { entries: true } } } },
      transferCredits: true,
    },
  });
  const defaultScale = await getDefaultScaleEntries();

  return requirements.map((r) => {
    const items: RequirementProgress["items"] = [];
    let applied = 0;
    for (const c of r.courses) {
      if (!c.finalLetter) continue;
      const scale = toScaleEntries(c.gradingScale, defaultScale);
      const entry = scale.find(
        (e) => e.letter.toUpperCase() === c.finalLetter!.toUpperCase()
      );
      const passing =
        (entry && entry.gpaPoints > 0) ||
        ["P", "S", "CR"].includes(c.finalLetter.toUpperCase());
      if (!passing) continue;
      applied += c.credits;
      items.push({ label: `${c.code} ${c.name}`, credits: c.credits, kind: "course" });
    }
    for (const t of r.transferCredits) {
      applied += t.credits;
      items.push({
        label: `${t.courseCode} ${t.title} (${t.institution})`,
        credits: t.credits,
        kind: "transfer",
      });
    }
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      requiredCredits: r.requiredCredits,
      appliedCredits: applied,
      items,
    };
  });
}
