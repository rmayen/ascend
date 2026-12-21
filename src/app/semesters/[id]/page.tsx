import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { courseInclude, getDefaultScaleEntries, summarizeCourse, toGpaInput } from "@/lib/data";
import { computeGpa, formatGpa } from "@/lib/grades";
import { createCourse, deleteSemester, updateSemester } from "@/lib/actions";
import { formatCredits, formatDate, formatPercent, toInputDate } from "@/lib/format";
import { DeleteButton } from "@/components/DeleteButton";
import { StatTile } from "@/components/StatTile";

export const dynamic = "force-dynamic";

export default async function SemesterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [semester, defaultScale, scales, requirements] = await Promise.all([
    prisma.semester.findUnique({
      where: { id },
      include: { courses: { orderBy: { code: "asc" }, include: courseInclude } },
    }),
    getDefaultScaleEntries(),
    prisma.gradingScale.findMany({ orderBy: { name: "asc" } }),
    prisma.degreeRequirement.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!semester) notFound();

  const summaries = semester.courses.map((c) => summarizeCourse(c, defaultScale));
  const gpa = computeGpa(summaries.map(toGpaInput));
  const gpaIsEstimate = summaries.some(
    (s) => !s.course.finalLetter && s.effectiveLetter !== null
  );
  const totalCredits = summaries.reduce((sum, s) => sum + s.course.credits, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{semester.name}</h1>
          <p className="text-sm text-ink-soft">
            {formatDate(semester.startDate)} – {formatDate(semester.endDate)}
          </p>
        </div>
        <details className="relative">
          <summary className="btn btn-secondary cursor-pointer list-none">
            Edit semester
          </summary>
          <div className="card absolute right-0 z-10 mt-2 w-80 space-y-3 px-4 py-4">
            <form action={updateSemester} className="space-y-3">
              <input type="hidden" name="id" value={semester.id} />
              <label className="block text-sm">
                <span className="mb-1 block text-xs text-ink-soft">Name</span>
                <input name="name" defaultValue={semester.name} required className="field" />
              </label>
              <div className="flex gap-3">
                <label className="block flex-1 text-sm">
                  <span className="mb-1 block text-xs text-ink-soft">Start</span>
                  <input
                    name="startDate"
                    type="date"
                    required
                    defaultValue={toInputDate(semester.startDate)}
                    className="field"
                  />
                </label>
                <label className="block flex-1 text-sm">
                  <span className="mb-1 block text-xs text-ink-soft">End</span>
                  <input
                    name="endDate"
                    type="date"
                    required
                    defaultValue={toInputDate(semester.endDate)}
                    className="field"
                  />
                </label>
              </div>
              <button type="submit" className="btn btn-primary">Save</button>
            </form>
            <form action={deleteSemester}>
              <input type="hidden" name="id" value={semester.id} />
              <DeleteButton
                label="Delete semester"
                confirmText={`Delete ${semester.name} and all of its courses?`}
              />
            </form>
          </div>
        </details>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Semester summary">
        <StatTile
          label="Semester GPA"
          value={formatGpa(gpa.gpa)}
          detail={gpaIsEstimate && gpa.gpa !== null ? "Estimate (term in progress)" : undefined}
        />
        <StatTile label="Credits" value={formatCredits(totalCredits)} />
        <StatTile label="Courses" value={String(summaries.length)} />
      </section>

      <section className="card px-4 py-4" aria-label="Courses">
        <h2 className="pb-3 text-sm font-medium">Courses</h2>
        {summaries.length === 0 ? (
          <p className="text-sm text-ink-soft">No courses yet. Add one below.</p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Credits</th>
                <th scope="col">Current %</th>
                <th scope="col">Letter</th>
                <th scope="col">Recorded</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.course.id}>
                  <td>
                    <Link href={`/courses/${s.course.id}`} className="hover:text-accent">
                      <span className="font-medium">{s.course.code}</span> {s.course.name}
                    </Link>
                  </td>
                  <td>{formatCredits(s.course.credits)}</td>
                  <td>{formatPercent(s.grade.percent)}</td>
                  <td>{s.computedLetter ?? "—"}</td>
                  <td>{s.course.finalLetter ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card px-4 py-4" aria-label="Add a course">
        <h2 className="pb-3 text-sm font-medium">Add a course</h2>
        <form action={createCourse} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input type="hidden" name="semesterId" value={semester.id} />
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Code</span>
            <input name="code" required className="field" placeholder="CS 341" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Name</span>
            <input name="name" required className="field" placeholder="Data Structures" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Credits</span>
            <input
              name="credits"
              type="number"
              min="0"
              max="30"
              step="0.5"
              defaultValue="3"
              required
              className="field"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Grading scale</span>
            <select name="gradingScaleId" className="field" defaultValue="">
              <option value="">Default scale</option>
              {scales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Rounding</span>
            <select name="rounding" className="field" defaultValue="NONE">
              <option value="NONE">No rounding</option>
              <option value="HALF_UP_WHOLE">Half-up to whole percent</option>
              <option value="HALF_UP_TENTH">Half-up to tenth</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Missing grades</span>
            <select name="missingPolicy" className="field" defaultValue="EXCLUDED">
              <option value="EXCLUDED">Ignore until graded</option>
              <option value="ZERO">Count as zero</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Requirement</span>
            <select name="requirementId" className="field" defaultValue="">
              <option value="">None</option>
              {requirements.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" name="countsTowardGpa" defaultChecked />
            Counts toward GPA
          </label>
          <div className="flex items-end">
            <button type="submit" className="btn btn-primary">Add course</button>
          </div>
        </form>
      </section>
    </div>
  );
}
