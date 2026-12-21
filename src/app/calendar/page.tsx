import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDateShort } from "@/lib/format";

export const dynamic = "force-dynamic";

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonth(raw: string | undefined): { year: number; month: number } {
  const match = raw?.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    if (month >= 0 && month <= 11) return { year, month };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: rawMonth } = await searchParams;
  const { year, month } = parseMonth(rawMonth);

  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const prev = monthKey(new Date(year, month - 1, 1));
  const next = monthKey(new Date(year, month + 1, 1));
  const today = new Date();

  const assignments = await prisma.assignment.findMany({
    where: {
      dueDate: {
        gte: new Date(year, month, 1),
        lt: new Date(year, month + 1, 1),
      },
    },
    orderBy: { dueDate: "asc" },
    include: { category: { include: { course: true } } },
  });

  const byDay = new Map<number, typeof assignments>();
  for (const a of assignments) {
    const day = a.dueDate!.getDate();
    byDay.set(day, [...(byDay.get(day) ?? []), a]);
  }

  // Calendar grid: weeks starting on Sunday.
  const cells: (number | null)[] = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= last.getDate(); d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthName = first.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Calendar</h1>
          <p className="text-sm text-ink-soft">Assignment deadlines by month.</p>
        </div>
        <nav className="flex items-center gap-2" aria-label="Month navigation">
          <Link href={`/calendar?month=${prev}`} className="btn btn-secondary">
            Previous
          </Link>
          <span className="px-2 text-sm font-medium">{monthName}</span>
          <Link href={`/calendar?month=${next}`} className="btn btn-secondary">
            Next
          </Link>
        </nav>
      </header>

      <section className="card overflow-hidden" aria-label={`Deadlines in ${monthName}`}>
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <th
                  key={d}
                  scope="col"
                  className="border-b border-grid px-2 py-2 text-left text-xs font-medium text-ink-soft"
                >
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: cells.length / 7 }, (_, w) => (
              <tr key={w}>
                {cells.slice(w * 7, w * 7 + 7).map((day, i) => {
                  const isToday =
                    day !== null &&
                    today.getFullYear() === year &&
                    today.getMonth() === month &&
                    today.getDate() === day;
                  return (
                    <td
                      key={i}
                      className="h-24 border-b border-r border-grid p-1.5 align-top last:border-r-0"
                    >
                      {day !== null ? (
                        <>
                          <span
                            className={
                              isToday
                                ? "inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-medium text-white"
                                : "text-xs text-ink-soft"
                            }
                          >
                            {day}
                          </span>
                          <ul className="space-y-0.5 pt-1">
                            {(byDay.get(day) ?? []).map((a) => (
                              <li key={a.id} className="truncate text-xs leading-tight">
                                <Link
                                  href={`/courses/${a.category.course.id}`}
                                  className={
                                    a.pointsEarned !== null
                                      ? "text-ink-soft line-through hover:text-accent"
                                      : "text-accent hover:underline"
                                  }
                                  title={`${a.category.course.code}: ${a.name}`}
                                >
                                  {a.category.course.code}: {a.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card px-4 py-4" aria-label="Deadline list">
        <h2 className="pb-3 text-sm font-medium">All deadlines in {monthName}</h2>
        {assignments.length === 0 ? (
          <p className="text-sm text-ink-soft">No deadlines this month.</p>
        ) : (
          <ul className="space-y-1.5">
            {assignments.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <Link href={`/courses/${a.category.course.id}`} className="hover:text-accent">
                    {a.name}
                  </Link>{" "}
                  <span className="text-xs text-ink-soft">
                    {a.category.course.code} · {a.category.name}
                    {a.pointsEarned !== null ? " · graded" : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-ink-soft">
                  {formatDateShort(a.dueDate!)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
