import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { courseInclude, getDefaultScaleEntries, summarizeCourse } from "@/lib/data";
import { toCsv } from "@/lib/csv";
import { toInputDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

/**
 * CSV export.
 * - ?courseId=... : one row per assignment in that course.
 * - no parameter  : one row per course across all semesters.
 */
export async function GET(request: NextRequest) {
  const courseId = request.nextUrl.searchParams.get("courseId");
  const defaultScale = await getDefaultScaleEntries();

  if (courseId) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { ...courseInclude, semester: true },
    });
    if (!course) return new Response("Course not found", { status: 404 });

    const summary = summarizeCourse(course, defaultScale);
    const dropped = new Set(
      summary.grade.categories.flatMap((c) => c.droppedAssignmentIds)
    );

    const rows: (string | number | null)[][] = [
      [
        "category",
        "category_weight_percent",
        "assignment",
        "due_date",
        "points_earned",
        "points_possible",
        "percent",
        "extra_credit",
        "excused",
        "dropped",
      ],
    ];
    for (const category of course.categories) {
      for (const a of category.assignments) {
        rows.push([
          category.name,
          category.weight,
          a.name,
          a.dueDate ? toInputDate(a.dueDate) : null,
          a.pointsEarned,
          a.pointsPossible,
          a.pointsEarned !== null && a.pointsPossible > 0
            ? ((100 * a.pointsEarned) / a.pointsPossible).toFixed(2)
            : null,
          a.isExtraCredit ? "yes" : "no",
          a.isExcused ? "yes" : "no",
          dropped.has(a.id) ? "yes" : "no",
        ]);
      }
    }
    const safeCode = course.code.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
    return csvResponse(toCsv(rows), `${safeCode}-assignments.csv`);
  }

  const semesters = await prisma.semester.findMany({
    orderBy: { startDate: "asc" },
    include: { courses: { orderBy: { code: "asc" }, include: courseInclude } },
  });

  const rows: (string | number | null)[][] = [
    [
      "semester",
      "course_code",
      "course_name",
      "credits",
      "current_percent",
      "computed_letter",
      "recorded_letter",
      "counts_toward_gpa",
    ],
  ];
  for (const semester of semesters) {
    for (const course of semester.courses) {
      const summary = summarizeCourse(course, defaultScale);
      rows.push([
        semester.name,
        course.code,
        course.name,
        course.credits,
        summary.grade.percent !== null ? summary.grade.percent.toFixed(2) : null,
        summary.computedLetter,
        course.finalLetter,
        course.countsTowardGpa ? "yes" : "no",
      ]);
    }
  }
  return csvResponse(toCsv(rows), "ascend-courses.csv");
}
