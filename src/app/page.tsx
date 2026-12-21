import Link from "next/link";
import { prisma } from "@/lib/db";
import {
  getCumulativeOverview,
  getRequirementProgress,
  getSemesterOverviews,
} from "@/lib/data";
import { formatGpa } from "@/lib/grades";
import { formatCredits, formatDate, formatPercent } from "@/lib/format";
import { StatTile } from "@/components/StatTile";
import { ProgressBar } from "@/components/ProgressBar";
import { GpaTrendChart } from "@/components/GpaTrendChart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const overviews = await getSemesterOverviews();
  const [cumulative, requirements, upcoming] = await Promise.all([
    getCumulativeOverview(overviews),
    getRequirementProgress(),
    prisma.assignment.findMany({
      where: { pointsEarned: null, isExcused: false, dueDate: { gte: new Date() } },
      orderBy: { dueDate: "asc" },
      take: 6,
      include: { category: { include: { course: true } } },
    }),
  ]);

  const chronological = [...overviews].sort(
    (a, b) => a.startDate.getTime() - b.startDate.getTime()
  );

  // Cumulative GPA after each semester, in order.
  const trend = chronological.map((s, i) => {
    let qualityPoints = 0;
    let gpaCredits = 0;
    for (const sem of chronological.slice(0, i + 1)) {
      qualityPoints += sem.gpa.qualityPoints;
      gpaCredits += sem.gpa.gpaCredits;
    }
    return {
      semester: s.name,
      gpa: s.gpa.gpa,
      cumulative: gpaCredits > 0 ? qualityPoints / gpaCredits : null,
    };
  });

  const requiredTotal = requirements.reduce((sum, r) => sum + r.requiredCredits, 0);
  const appliedTotal = requirements.reduce(
    (sum, r) => sum + Math.min(r.appliedCredits, r.requiredCredits),
    0
  );
  const inProgress = overviews
    .flatMap((s) => s.summaries)
    .filter((c) => !c.course.finalLetter && c.grade.percent !== null);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-ink-soft">
            Where your degree stands right now.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/api/export/csv" className="btn btn-secondary" download>
            Export CSV
          </a>
          <a href="/api/export/pdf" className="btn btn-secondary" download>
            Export PDF
          </a>
        </div>
      </header>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <StatTile
          label="Cumulative GPA"
          value={formatGpa(cumulative.cumulative.gpa)}
          detail={cumulative.gpaIsEstimate ? "Includes in-progress estimates" : "Recorded grades only"}
        />
        <StatTile
          label="Credits earned"
          value={formatCredits(cumulative.cumulative.earnedCredits)}
          detail={`${formatCredits(cumulative.transferCreditTotal)} from transfer`}
        />
        <StatTile
          label="Degree progress"
          value={
            requiredTotal > 0
              ? `${Math.round((100 * appliedTotal) / requiredTotal)}%`
              : "—"
          }
          detail={
            requiredTotal > 0
              ? `${formatCredits(appliedTotal)} of ${formatCredits(requiredTotal)} required credits`
              : "No requirements configured"
          }
        />
        <StatTile
          label="Courses in progress"
          value={String(inProgress.length)}
          detail="With graded work this term"
        />
      </section>

      <section className="card px-4 py-4" aria-label="GPA trend">
        <h2 className="pb-2 text-sm font-medium">GPA by semester</h2>
        {trend.filter((t) => t.gpa !== null).length >= 2 ? (
          <GpaTrendChart data={trend} />
        ) : (
          <p className="text-sm text-ink-soft">
            The trend chart appears once two semesters have grades. See the{" "}
            <Link href="/gpa" className="text-accent underline">
              GPA page
            </Link>{" "}
            for the numbers.
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card px-4 py-4" aria-label="Degree requirements">
          <div className="flex items-baseline justify-between pb-3">
            <h2 className="text-sm font-medium">Degree requirements</h2>
            <Link href="/degree" className="text-xs text-accent underline">
              Manage
            </Link>
          </div>
          {requirements.length === 0 ? (
            <p className="text-sm text-ink-soft">
              No requirements configured yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {requirements.map((r) => (
                <li key={r.id}>
                  <div className="flex items-baseline justify-between pb-1 text-sm">
                    <span>{r.name}</span>
                    <span className="text-xs text-ink-soft">
                      {formatCredits(Math.min(r.appliedCredits, r.requiredCredits))} /{" "}
                      {formatCredits(r.requiredCredits)} cr
                    </span>
                  </div>
                  <ProgressBar
                    value={r.appliedCredits}
                    max={r.requiredCredits}
                    label={`${r.name} progress`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card px-4 py-4" aria-label="Upcoming deadlines">
          <div className="flex items-baseline justify-between pb-3">
            <h2 className="text-sm font-medium">Upcoming deadlines</h2>
            <Link href="/calendar" className="text-xs text-accent underline">
              Calendar
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-ink-soft">Nothing due. Enjoy it.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <Link
                      href={`/courses/${a.category.course.id}`}
                      className="hover:text-accent"
                    >
                      {a.name}
                    </Link>{" "}
                    <span className="text-xs text-ink-soft">
                      {a.category.course.code}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-soft">
                    {a.dueDate ? formatDate(a.dueDate) : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card px-4 py-4" aria-label="Current courses">
        <h2 className="pb-3 text-sm font-medium">This term</h2>
        {inProgress.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No in-progress courses with grades yet.
          </p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Credits</th>
                <th scope="col">Current grade</th>
                <th scope="col">Letter</th>
              </tr>
            </thead>
            <tbody>
              {inProgress.map((c) => (
                <tr key={c.course.id}>
                  <td>
                    <Link href={`/courses/${c.course.id}`} className="hover:text-accent">
                      <span className="font-medium">{c.course.code}</span>{" "}
                      {c.course.name}
                    </Link>
                  </td>
                  <td>{formatCredits(c.course.credits)}</td>
                  <td>{formatPercent(c.grade.percent)}</td>
                  <td>{c.computedLetter ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
