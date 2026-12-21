# Architecture

## Overview

Ascend is a single Next.js application (App Router) backed by PostgreSQL via
Prisma. There is no separate API service: pages are server components that
query the database directly, mutations are server actions, and the two export
endpoints are route handlers.

```
 Browser
 ├─ server-rendered pages (dashboard, semesters, courses, GPA, degree,
 │  calendar, scales, transfer)
 ├─ client islands: WhatIfPanel, FinalExamCalculator, ScaleEditor,
 │  GpaTrendChart, DeleteButton
 │        │ imports (pure functions, no I/O)
 │        ▼
 │   grade engine  src/lib/grades/
 │        ▲
 │        │ imports
 ├────────┼─────────────────────────────────────────────
 │ Next.js server
 │  ├─ pages (server components) ── src/lib/data.ts ──┐
 │  ├─ server actions  src/lib/actions.ts (zod)       │
 │  └─ route handlers  /api/export/{csv,pdf}          │
 │                                              Prisma client
 │                                                    │
 └──────────────────────────────────────────── PostgreSQL (docker, port 5435)
```

## Layers

1. **Grade engine** (`src/lib/grades/`): pure TypeScript functions and plain
   types. No Prisma, no React. This is where every grading rule lives:
   weighted categories, drop-lowest, extra credit, excused work, missing-grade
   policies, rounding, scale lookup, the final exam solver, what-if
   projection, and GPA/transfer math. The unit tests target this layer.

2. **Data access** (`src/lib/db.ts`, `src/lib/data.ts`, `src/lib/mappers.ts`):
   a Prisma client singleton, query helpers, and mappers that convert Prisma
   rows into engine inputs. `summarizeCourse` is the one place that combines
   a course's rows, scale resolution, and the engine into a display-ready
   summary.

3. **Mutations** (`src/lib/actions.ts`): server actions, one per operation,
   validated with zod. Forms post to them directly; no client-side state
   management is needed for CRUD.

4. **UI** (`src/app/`, `src/components/`): server components for everything
   static, small client components where live recomputation matters. The
   client calculators import the same engine functions the server uses, so
   the numbers cannot drift between the two.

## Data model

- `Semester` 1-n `Course` 1-n `Category` 1-n `Assignment`
- `GradingScale` 1-n `GradingScaleEntry`; a course optionally references a
  scale and otherwise uses the app default (`isDefault`).
- `TransferCredit` is independent of semesters.
- `DegreeRequirement` is referenced optionally by both `Course` and
  `TransferCredit`; progress is computed, never stored.

Computed values (grades, GPA, progress) are never persisted. Every page
recomputes from raw rows, which keeps the database free of derived state and
makes the engine the single source of truth for the math.

## Key flows

- **Course page**: one query loads the course with categories, assignments,
  and scale. The server renders the stored state; the same data is serialized
  as props into the what-if and final exam client components, which re-run
  the engine locally on every keystroke.
- **GPA**: each semester's courses are reduced to `(letter, credits, scale)`
  triples. A recorded final letter wins; otherwise the computed letter is
  used and the result is labeled an estimate.
- **Exports**: route handlers reuse the same data helpers, then emit CSV
  (hand-rolled RFC 4180 writer) or PDF (pdf-lib, no headless browser).
