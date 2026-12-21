import Link from "next/link";
import { getCumulativeOverview, getSemesterOverviews } from "@/lib/data";
import { formatGpa } from "@/lib/grades";
import { formatCredits } from "@/lib/format";
import { StatTile } from "@/components/StatTile";
import { GpaTrendChart } from "@/components/GpaTrendChart";

export const dynamic = "force-dynamic";

export default async function GpaPage() {
  const overviews = await getSemesterOverviews();
  const cumulative = await getCumulativeOverview(overviews);

  const chronological = [...overviews].sort(
    (a, b) => a.startDate.getTime() - b.startDate.getTime()
  );

  let runningPoints = 0;
  let runningCredits = 0;
  const rows = chronological.map((s) => {
    runningPoints += s.gpa.qualityPoints;
    runningCredits += s.gpa.gpaCredits;
    return {
      ...s,
      runningGpa: runningCredits > 0 ? runningPoints / runningCredits : null,
    };
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">GPA</h1>
        <p className="text-sm text-ink-soft">
          Semester and cumulative GPA. In-progress semesters use computed
          letters and are labeled as estimates.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="GPA summary">
        <StatTile
          label="Cumulative GPA"
          value={formatGpa(cumulative.cumulative.gpa)}
          detail={cumulative.gpaIsEstimate ? "Includes estimates" : undefined}
        />
        <StatTile
          label="Quality points"
          value={cumulative.cumulative.qualityPoints.toFixed(1)}
        />
        <StatTile
          label="GPA credits"
          value={formatCredits(cumulative.cumulative.gpaCredits)}
        />
        <StatTile
          label="Credits earned"
          value={formatCredits(cumulative.cumulative.earnedCredits)}
          detail={`${formatCredits(cumulative.transferCreditTotal)} from transfer`}
        />
      </section>

      <section className="card px-4 py-4" aria-label="GPA trend">
        <h2 className="pb-2 text-sm font-medium">Trend</h2>
        {rows.filter((r) => r.gpa.gpa !== null).length >= 2 ? (
          <GpaTrendChart
            data={rows.map((r) => ({
              semester: r.name,
              gpa: r.gpa.gpa,
              cumulative: r.runningGpa,
            }))}
          />
        ) : (
          <p className="text-sm text-ink-soft">
            The chart appears once two semesters have grades.
          </p>
        )}
      </section>

      <section className="card px-4 py-4" aria-label="GPA by semester">
        <h2 className="pb-3 text-sm font-medium">By semester</h2>
        {rows.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No semesters yet.{" "}
            <Link href="/semesters" className="text-accent underline">
              Add one
            </Link>
            .
          </p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th scope="col">Semester</th>
                <th scope="col">Courses</th>
                <th scope="col">GPA credits</th>
                <th scope="col">Semester GPA</th>
                <th scope="col">Cumulative GPA</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/semesters/${r.id}`} className="font-medium hover:text-accent">
                      {r.name}
                    </Link>
                    {r.gpaIsEstimate && r.gpa.gpa !== null ? (
                      <span className="text-xs text-ink-soft"> (est.)</span>
                    ) : null}
                  </td>
                  <td>{r.summaries.length}</td>
                  <td>{formatCredits(r.gpa.gpaCredits)}</td>
                  <td>{formatGpa(r.gpa.gpa)}</td>
                  <td>{formatGpa(r.runningGpa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="pt-3 text-xs text-ink-soft">
          Transfer credits add earned credits but do not affect the GPA unless a
          transfer record is explicitly marked as GPA-bearing.
        </p>
      </section>
    </div>
  );
}
