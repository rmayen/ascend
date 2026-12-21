import Link from "next/link";
import { getSemesterOverviews } from "@/lib/data";
import { formatGpa } from "@/lib/grades";
import { formatDate } from "@/lib/format";
import { SemesterForm } from "@/components/SemesterForm";

export const dynamic = "force-dynamic";

export default async function SemestersPage() {
  const semesters = await getSemesterOverviews();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Semesters</h1>
        <p className="text-sm text-ink-soft">
          Every term, with its courses and GPA.
        </p>
      </header>

      <section className="card px-4 py-4" aria-label="All semesters">
        {semesters.length === 0 ? (
          <p className="text-sm text-ink-soft">No semesters yet. Add one below.</p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th scope="col">Semester</th>
                <th scope="col">Dates</th>
                <th scope="col">Courses</th>
                <th scope="col">GPA</th>
              </tr>
            </thead>
            <tbody>
              {semesters.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link
                      href={`/semesters/${s.id}`}
                      className="font-medium hover:text-accent"
                    >
                      {s.name}
                    </Link>
                  </td>
                  <td className="text-ink-soft">
                    {formatDate(s.startDate)} – {formatDate(s.endDate)}
                  </td>
                  <td>{s.summaries.length}</td>
                  <td>
                    {formatGpa(s.gpa.gpa)}
                    {s.gpaIsEstimate && s.gpa.gpa !== null ? (
                      <span className="text-xs text-ink-soft"> (est.)</span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card px-4 py-4" aria-label="Add a semester">
        <h2 className="pb-3 text-sm font-medium">Add a semester</h2>
        <SemesterForm />
      </section>
    </div>
  );
}
