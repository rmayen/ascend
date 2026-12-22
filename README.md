# Ascend

Academic planning and grade analytics for a single student. Track semesters,
courses, weighted grades, GPA, transfer credit, and progress toward a degree.
Built after transferring from a community college, where keeping credits,
grading policies, and requirements straight across two schools turned out to
be harder than any one spreadsheet could handle.

![Dashboard](docs/dashboard.jpg)

## Stack

- Next.js 15 (App Router), React 19, TypeScript
- Prisma 6 with PostgreSQL 16 (Docker Compose for the database)
- Tailwind CSS 4
- Vitest for the test suite, pdf-lib for the PDF export

## What it does

- Semesters and courses with per-course grading settings: category weights,
  drop-lowest rules, extra credit, excused assignments, a missing-grade policy
  (ignore until graded, or count as zero), and an explicit rounding rule.
- Custom grading scales (letter cutoffs and GPA points) per course, with an
  app-wide default.
- Weighted grade calculation that renormalizes around categories with no
  graded work yet, so early-semester grades reflect only what has been graded.
- Final exam calculator: the score needed on the final for each letter grade
  or any custom target.
- What-if projections: type hypothetical scores and watch the course grade
  move. Nothing is saved.
- Semester and cumulative GPA, with in-progress estimates clearly labeled.
- Transfer credit tracking. By default transfer credits add earned credits
  without affecting GPA; a record can be marked GPA-bearing if a school counts
  it.
- Configurable degree requirements with a progress dashboard. Only recorded
  passing grades and transfer credits are applied.
- A deadline calendar, CSV exports (per course and all courses), and a PDF
  academic summary.

## Running it

Requirements: Node 22+, Docker.

```sh
cp .env.example .env
docker compose up -d        # PostgreSQL on port 5435 (or: docker-compose up -d)
npm install
npx prisma migrate dev      # create the schema
npm run db:seed             # optional: fictional demo data
npm run dev                 # http://localhost:3000
```

The seed data is a fictional transfer student; every institution, course, and
grade in it is invented.

## Testing

```sh
npm test
```

The suite is 62 tests. It covers the grade engine: weighted grades, drop-lowest,
extra credit, missing-grade policies, rounding and letter lookup, the final
exam solver, what-if projections, and GPA math including transfer credit.
The engine is plain TypeScript with no database dependency, which is what
makes it testable in isolation.

## Design decisions

- The grade engine (`src/lib/grades/`) is pure functions over plain types,
  decoupled from Prisma. Pages map database rows into engine inputs. The same
  code runs on the server for stored grades and in the browser for the live
  calculators.
- Mutations are Next.js server actions invoked from plain HTML forms, with
  zod validation as the real input boundary. Client components are used only
  where live interactivity matters (what-if, final exam calculator, scale
  editor, charts).
- Grade edge cases are explicit settings, not guesses: missing-grade policy
  and rounding are per-course choices, extra credit adds points without
  adding the denominator, drop-lowest drops by percentage and never drops
  extra credit, and an excused assignment leaves the calculation entirely.
- Rounding and scales are user configuration. The app never assumes a
  particular university's policy; the built-in defaults are labeled as
  defaults.
- Single user, no authentication: it is a personal tool, which keeps the
  focus on the grade math and the data model.

## Limitations

- Single-user by design; there are no accounts.
- Degree requirements are credit-count groups. Rules like "any two of these
  five courses" or GPA minimums inside a requirement are not modeled.
- The GPA for an in-progress course is an estimate from current scores and is
  labeled as such; the registrar's number is whatever the registrar says.
- The PDF export is a plain summary document, not an official transcript.
- No timezone handling beyond the local machine; due dates are day-granular.
