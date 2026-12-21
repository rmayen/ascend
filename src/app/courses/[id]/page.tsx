import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { courseInclude, getDefaultScaleEntries, summarizeCourse } from "@/lib/data";
import { toCategoryInputs } from "@/lib/mappers";
import {
  createAssignment,
  createCategory,
  deleteAssignment,
  deleteCategory,
  deleteCourse,
  updateAssignment,
  updateCategory,
  updateCourse,
} from "@/lib/actions";
import { formatCredits, formatDate, formatPercent, toInputDate } from "@/lib/format";
import { DeleteButton } from "@/components/DeleteButton";
import { StatTile } from "@/components/StatTile";
import { FinalExamCalculator } from "@/components/FinalExamCalculator";
import { WhatIfPanel } from "@/components/WhatIfPanel";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [course, defaultScale, scales, requirements] = await Promise.all([
    prisma.course.findUnique({
      where: { id },
      include: { ...courseInclude, semester: true },
    }),
    getDefaultScaleEntries(),
    prisma.gradingScale.findMany({ orderBy: { name: "asc" } }),
    prisma.degreeRequirement.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!course) notFound();

  const summary = summarizeCourse(course, defaultScale);
  const categoryInputs = toCategoryInputs(course);
  const weightWarning =
    summary.grade.totalWeight !== 100 && course.categories.length > 0;
  const categoryResults = new Map(
    summary.grade.categories.map((c) => [c.categoryId, c])
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-ink-soft">
            <Link href={`/semesters/${course.semesterId}`} className="underline hover:text-accent">
              {course.semester.name}
            </Link>
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            {course.code} — {course.name}
          </h1>
          <p className="text-sm text-ink-soft">
            {formatCredits(course.credits)} credits
            {course.countsTowardGpa ? "" : " · does not count toward GPA"}
            {course.finalLetter ? ` · recorded grade ${course.finalLetter}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/export/csv?courseId=${course.id}`}
            className="btn btn-secondary"
            download
          >
            Export CSV
          </a>
          <details className="relative">
            <summary className="btn btn-secondary cursor-pointer list-none">
              Course settings
            </summary>
            <div className="card absolute right-0 z-10 mt-2 w-96 space-y-3 px-4 py-4">
              <form action={updateCourse} className="space-y-3">
                <input type="hidden" name="id" value={course.id} />
                <input type="hidden" name="semesterId" value={course.semesterId} />
                <div className="flex gap-3">
                  <label className="block w-28 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">Code</span>
                    <input name="code" defaultValue={course.code} required className="field" />
                  </label>
                  <label className="block flex-1 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">Name</span>
                    <input name="name" defaultValue={course.name} required className="field" />
                  </label>
                </div>
                <div className="flex gap-3">
                  <label className="block w-24 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">Credits</span>
                    <input
                      name="credits"
                      type="number"
                      min="0"
                      max="30"
                      step="0.5"
                      defaultValue={course.credits}
                      required
                      className="field"
                    />
                  </label>
                  <label className="block w-28 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">
                      Recorded grade
                    </span>
                    <input
                      name="finalLetter"
                      defaultValue={course.finalLetter ?? ""}
                      placeholder="e.g. A"
                      className="field"
                    />
                  </label>
                  <label className="block flex-1 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">Scale</span>
                    <select
                      name="gradingScaleId"
                      className="field"
                      defaultValue={course.gradingScaleId ?? ""}
                    >
                      <option value="">Default scale</option>
                      {scales.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="flex gap-3">
                  <label className="block flex-1 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">Rounding</span>
                    <select name="rounding" className="field" defaultValue={course.rounding}>
                      <option value="NONE">No rounding</option>
                      <option value="HALF_UP_WHOLE">Half-up to whole</option>
                      <option value="HALF_UP_TENTH">Half-up to tenth</option>
                    </select>
                  </label>
                  <label className="block flex-1 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">
                      Missing grades
                    </span>
                    <select
                      name="missingPolicy"
                      className="field"
                      defaultValue={course.missingPolicy}
                    >
                      <option value="EXCLUDED">Ignore until graded</option>
                      <option value="ZERO">Count as zero</option>
                    </select>
                  </label>
                </div>
                <div className="flex items-center gap-4">
                  <label className="block flex-1 text-sm">
                    <span className="mb-1 block text-xs text-ink-soft">Requirement</span>
                    <select
                      name="requirementId"
                      className="field"
                      defaultValue={course.requirementId ?? ""}
                    >
                      <option value="">None</option>
                      {requirements.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 pt-4 text-sm">
                    <input
                      type="checkbox"
                      name="countsTowardGpa"
                      defaultChecked={course.countsTowardGpa}
                    />
                    Counts toward GPA
                  </label>
                </div>
                <button type="submit" className="btn btn-primary">Save</button>
              </form>
              <form action={deleteCourse}>
                <input type="hidden" name="id" value={course.id} />
                <input type="hidden" name="semesterId" value={course.semesterId} />
                <DeleteButton
                  label="Delete course"
                  confirmText={`Delete ${course.code} and all of its grades?`}
                />
              </form>
            </div>
          </details>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Grade summary">
        <StatTile
          label="Current grade"
          value={formatPercent(summary.grade.percent)}
          detail={
            summary.grade.percent === null
              ? "Nothing graded yet"
              : `Based on ${formatCredits(summary.grade.activeWeight)} of ${formatCredits(summary.grade.totalWeight)} weight`
          }
        />
        <StatTile label="Letter" value={summary.computedLetter ?? "—"} />
        <StatTile
          label="Missing grades"
          value={course.missingPolicy === "ZERO" ? "Count as zero" : "Ignored"}
          detail={
            course.rounding === "NONE"
              ? "No rounding"
              : course.rounding === "HALF_UP_WHOLE"
                ? "Rounds half-up to whole"
                : "Rounds half-up to tenth"
          }
        />
      </section>

      {weightWarning ? (
        <p className="rounded-md border border-warn bg-page px-3 py-2 text-sm">
          Category weights add up to {formatCredits(summary.grade.totalWeight)}
          %, not 100%. They are treated as relative shares.
        </p>
      ) : null}

      <section className="space-y-4" aria-label="Categories and assignments">
        {course.categories.map((category) => {
          const result = categoryResults.get(category.id);
          const dropped = new Set(result?.droppedAssignmentIds ?? []);
          return (
            <div key={category.id} className="card px-4 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
                <h2 className="text-sm font-medium">
                  {category.name}{" "}
                  <span className="text-xs font-normal text-ink-soft">
                    {formatCredits(category.weight)}% of grade
                    {category.dropLowest > 0
                      ? ` · drops lowest ${category.dropLowest}`
                      : ""}
                    {category.isFinalExam ? " · final exam" : ""}
                  </span>
                </h2>
                <p className="text-sm">
                  {result?.percent != null
                    ? `${formatPercent(result.percent)} (${formatCredits(result.earned)}/${formatCredits(result.possible)} pts)`
                    : "No grades yet"}
                </p>
              </div>

              {category.assignments.length === 0 ? (
                <p className="pb-2 text-sm text-ink-soft">No assignments yet.</p>
              ) : (
                <table className="table-base mb-3">
                  <thead>
                    <tr>
                      <th scope="col">Assignment</th>
                      <th scope="col">Due</th>
                      <th scope="col">Score</th>
                      <th scope="col">Percent</th>
                      <th scope="col">Flags</th>
                      <th scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {category.assignments.map((a) => {
                      const flags = [
                        a.isExtraCredit ? "extra credit" : null,
                        a.isExcused ? "excused" : null,
                        dropped.has(a.id) ? "dropped" : null,
                        a.pointsEarned === null && !a.isExcused ? "ungraded" : null,
                      ].filter(Boolean);
                      return (
                        <tr key={a.id} className={dropped.has(a.id) || a.isExcused ? "text-ink-soft" : ""}>
                          <td>{a.name}</td>
                          <td className="whitespace-nowrap">
                            {a.dueDate ? formatDate(a.dueDate) : "—"}
                          </td>
                          <td className="whitespace-nowrap">
                            {a.pointsEarned !== null ? formatCredits(a.pointsEarned) : "—"} /{" "}
                            {formatCredits(a.pointsPossible)}
                          </td>
                          <td>
                            {a.pointsEarned !== null && a.pointsPossible > 0
                              ? formatPercent((100 * a.pointsEarned) / a.pointsPossible)
                              : "—"}
                          </td>
                          <td className="text-xs text-ink-soft">{flags.join(", ") || "—"}</td>
                          <td>
                            <details>
                              <summary className="cursor-pointer text-xs text-accent">
                                Edit
                              </summary>
                              <div className="space-y-2 pt-2">
                                <form
                                  action={updateAssignment}
                                  className="flex flex-wrap items-end gap-2"
                                >
                                  <input type="hidden" name="id" value={a.id} />
                                  <input type="hidden" name="categoryId" value={category.id} />
                                  <input type="hidden" name="courseId" value={course.id} />
                                  <label className="block text-xs text-ink-soft">
                                    Name
                                    <input
                                      name="name"
                                      defaultValue={a.name}
                                      required
                                      className="field mt-1 w-40"
                                    />
                                  </label>
                                  <label className="block text-xs text-ink-soft">
                                    Due
                                    <input
                                      name="dueDate"
                                      type="date"
                                      defaultValue={a.dueDate ? toInputDate(a.dueDate) : ""}
                                      className="field mt-1 w-36"
                                    />
                                  </label>
                                  <label className="block text-xs text-ink-soft">
                                    Earned
                                    <input
                                      name="pointsEarned"
                                      type="number"
                                      min="0"
                                      step="0.1"
                                      defaultValue={a.pointsEarned ?? ""}
                                      className="field mt-1 w-20"
                                    />
                                  </label>
                                  <label className="block text-xs text-ink-soft">
                                    Possible
                                    <input
                                      name="pointsPossible"
                                      type="number"
                                      min="0"
                                      step="0.1"
                                      defaultValue={a.pointsPossible}
                                      required
                                      className="field mt-1 w-20"
                                    />
                                  </label>
                                  <label className="flex items-center gap-1 pb-2 text-xs">
                                    <input
                                      type="checkbox"
                                      name="isExtraCredit"
                                      defaultChecked={a.isExtraCredit}
                                    />
                                    Extra credit
                                  </label>
                                  <label className="flex items-center gap-1 pb-2 text-xs">
                                    <input
                                      type="checkbox"
                                      name="isExcused"
                                      defaultChecked={a.isExcused}
                                    />
                                    Excused
                                  </label>
                                  <button type="submit" className="btn btn-primary">
                                    Save
                                  </button>
                                </form>
                                <form action={deleteAssignment}>
                                  <input type="hidden" name="id" value={a.id} />
                                  <input type="hidden" name="courseId" value={course.id} />
                                  <DeleteButton
                                    label="Delete assignment"
                                    confirmText={`Delete ${a.name}?`}
                                  />
                                </form>
                              </div>
                            </details>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              <details className="pb-1">
                <summary className="cursor-pointer text-xs text-accent">
                  Add assignment
                </summary>
                <form
                  action={createAssignment}
                  className="flex flex-wrap items-end gap-2 pt-2"
                >
                  <input type="hidden" name="categoryId" value={category.id} />
                  <input type="hidden" name="courseId" value={course.id} />
                  <label className="block text-xs text-ink-soft">
                    Name
                    <input name="name" required className="field mt-1 w-40" />
                  </label>
                  <label className="block text-xs text-ink-soft">
                    Due
                    <input name="dueDate" type="date" className="field mt-1 w-36" />
                  </label>
                  <label className="block text-xs text-ink-soft">
                    Earned
                    <input
                      name="pointsEarned"
                      type="number"
                      min="0"
                      step="0.1"
                      className="field mt-1 w-20"
                      placeholder="blank"
                    />
                  </label>
                  <label className="block text-xs text-ink-soft">
                    Possible
                    <input
                      name="pointsPossible"
                      type="number"
                      min="0"
                      step="0.1"
                      defaultValue="100"
                      required
                      className="field mt-1 w-20"
                    />
                  </label>
                  <label className="flex items-center gap-1 pb-2 text-xs">
                    <input type="checkbox" name="isExtraCredit" /> Extra credit
                  </label>
                  <button type="submit" className="btn btn-primary">Add</button>
                </form>
              </details>

              <details>
                <summary className="cursor-pointer text-xs text-ink-soft">
                  Category settings
                </summary>
                <div className="space-y-2 pt-2">
                  <form action={updateCategory} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="courseId" value={course.id} />
                    <label className="block text-xs text-ink-soft">
                      Name
                      <input
                        name="name"
                        defaultValue={category.name}
                        required
                        className="field mt-1 w-40"
                      />
                    </label>
                    <label className="block text-xs text-ink-soft">
                      Weight %
                      <input
                        name="weight"
                        type="number"
                        min="0"
                        step="0.1"
                        defaultValue={category.weight}
                        required
                        className="field mt-1 w-24"
                      />
                    </label>
                    <label className="block text-xs text-ink-soft">
                      Drop lowest
                      <input
                        name="dropLowest"
                        type="number"
                        min="0"
                        step="1"
                        defaultValue={category.dropLowest}
                        className="field mt-1 w-20"
                      />
                    </label>
                    <label className="flex items-center gap-1 pb-2 text-xs">
                      <input
                        type="checkbox"
                        name="isFinalExam"
                        defaultChecked={category.isFinalExam}
                      />
                      Final exam
                    </label>
                    <button type="submit" className="btn btn-primary">Save</button>
                  </form>
                  <form action={deleteCategory}>
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="courseId" value={course.id} />
                    <DeleteButton
                      label="Delete category"
                      confirmText={`Delete ${category.name} and its assignments?`}
                    />
                  </form>
                </div>
              </details>
            </div>
          );
        })}

        <div className="card px-4 py-4">
          <h2 className="pb-2 text-sm font-medium">Add a category</h2>
          <form action={createCategory} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="courseId" value={course.id} />
            <label className="block text-xs text-ink-soft">
              Name
              <input name="name" required className="field mt-1 w-40" placeholder="Homework" />
            </label>
            <label className="block text-xs text-ink-soft">
              Weight %
              <input
                name="weight"
                type="number"
                min="0"
                step="0.1"
                required
                className="field mt-1 w-24"
                placeholder="20"
              />
            </label>
            <label className="block text-xs text-ink-soft">
              Drop lowest
              <input
                name="dropLowest"
                type="number"
                min="0"
                step="1"
                defaultValue="0"
                className="field mt-1 w-20"
              />
            </label>
            <label className="flex items-center gap-1 pb-2 text-xs">
              <input type="checkbox" name="isFinalExam" /> Final exam
            </label>
            <button type="submit" className="btn btn-primary">Add category</button>
          </form>
        </div>
      </section>

      <section className="card px-4 py-4" aria-label="Final exam calculator">
        <h2 className="pb-3 text-sm font-medium">Final exam calculator</h2>
        <FinalExamCalculator
          categories={categoryInputs}
          missingPolicy={course.missingPolicy}
          scale={summary.scale}
        />
      </section>

      <section className="card px-4 py-4" aria-label="What-if projections">
        <h2 className="pb-3 text-sm font-medium">What-if projections</h2>
        <WhatIfPanel
          categories={categoryInputs}
          missingPolicy={course.missingPolicy}
          scale={summary.scale}
          rounding={course.rounding}
        />
      </section>
    </div>
  );
}
