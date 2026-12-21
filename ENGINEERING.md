# Engineering notes

The hard part of a grade tracker is not CRUD; it is the grade math, where
every rule has an edge case someone's syllabus exploits. This file documents
the decisions and the reasoning.

## Grade engine semantics

All of this is implemented in `src/lib/grades/` and pinned by unit tests.

### Category scoring (`weighted.ts`)

A category is scored as points earned over points possible across the
assignments that count:

- **Excused** assignments are removed before anything else happens.
- **Missing grades** (`pointsEarned = null`) follow the course's policy:
  - `EXCLUDED`: ignored until a score exists. Early in the term the grade
    reflects only graded work.
  - `ZERO`: counted as zero earned points. This is the "everything not
    turned in is a zero" reading some instructors use, and it is deliberately
    pessimistic for ungraded future work; the UI labels the policy on the
    course page.
  - Ungraded **extra credit** is ignored under both policies. Extra credit
    can only help, so a missing bonus never hurts.
- **Drop lowest n** removes the n lowest regular assignments by percentage
  (earned/possible), not raw points, since assignments have different sizes.
  Extra credit is never dropped. Under `ZERO`, a missing assignment counted
  as zero can be the one dropped. At least one regular assignment is always
  kept, so a drop rule can never empty a category.
- **Extra credit** adds earned points to the numerator without adding
  possible points to the denominator. A category and therefore a course can
  exceed 100%; the engine does not cap it. A category whose only graded work
  is extra credit has no denominator, so its percent stays null until a
  regular assignment is graded; bonus points cannot invent a percentage on
  their own.

### Course grade

Categories are weighted shares. Two deliberate choices:

- A category with no gradable data is **excluded and the remaining weights
  renormalized**. With homework at 60% (graded) and a final at 40% (not
  given), the grade is the homework percentage, not homework times 0.6.
  The final exam solver uses the same renormalization so its answer matches
  what the grade will become once the final is in.
- Weights that do not sum to 100 are treated as relative shares. Syllabi
  with 105 points of weight exist; the UI warns instead of refusing.

### Rounding (`scale.ts`)

Rounding is a per-course setting (`NONE`, half-up to a whole percent,
half-up to a tenth), applied once, when mapping the percentage to a letter.
It defaults to `NONE` because rounding is instructor discretion, not policy;
the app never silently assumes an 89.5 is an A. Half-up rounding adds a 1e-9
epsilon so a float like 89.49999999999 produced by an exact 89.5 still
rounds up; the tests cover that boundary.

### Scales and GPA (`gpa.ts`)

Scales are data: ordered cutoffs with GPA points, editable per course. Every
scale saved through the app must include a 0% floor row (the editor and the
server action both enforce it), and `letterFor` returns null for a
percentage below every cutoff rather than guessing the scale's lowest
letter. GPA is quality points over GPA credits. Specifics:

- A recorded final letter always beats a computed one. In-progress GPA is
  labeled an estimate everywhere it appears.
- Letters the scale does not define (e.g. W) are skipped, not guessed.
- Pass/fail courses (`countsTowardGpa = false`) earn credits on P/S/CR
  without touching the GPA.
- Transfer credits add earned credits only, unless a record is explicitly
  marked GPA-bearing with per-credit points. The default models the common
  "credits transfer, grades do not" policy, and the schema makes the
  exception explicit rather than implicit.

### Final exam solver (`finalExam.ts`)

Solves `target = other * (1 - w) + required * w` for `required`, where `w`
is the final's share of the renormalized weight. Results below 0 are
reported as "already secured" and above 100 as "not achievable without
extra credit" rather than clamped, because the raw number is informative.
If the final category already has scores, the calculator ignores them and
says so, answering for the category as a whole.

## Input errors and exports

Semester and grading scale forms return validation failures as action state
(`useActionState`), so messages appear inline and the submitted values are
restored instead of a 500 page; a route-level error boundary catches
anything else. The scale editor also validates client-side (floor row,
unique letters) and the database backs it up with a unique constraint per
scale and letter. CSV export quotes per RFC 4180 and prefixes
formula-looking cells (leading `=`, `+`, `-`, `@`, tab) with a quote so a
hostile assignment name cannot execute in a spreadsheet. PDF export
sanitizes text to WinAnsi (diacritics stripped where possible, `?`
otherwise) because pdf-lib's standard fonts cannot encode anything else; the
export always succeeds even if a name is entirely non-Latin.

## Concurrency and consistency

Single user, single process. The only multi-statement writes (scale replace,
set-default-scale) run in `prisma.$transaction`. Derived values are never
stored, so there is no cache invalidation problem beyond Next.js
`revalidatePath`.

## Testing strategy

The engine is pure, so the 62 Vitest tests run with no database and finish
in under a second. They pin every rule above, including the unpleasant ones:
drop-by-ratio versus drop-by-points, ungraded extra credit under `ZERO`,
weight renormalization, float noise at rounding boundaries, unknown letters,
and transfer GPA exceptions. CI also runs lint and a production build with a
disposable PostgreSQL service for `prisma migrate deploy`.

What is deliberately not unit tested: the pages. They are thin maps from
queries to markup; the browser pass (create semester, course, category,
assignment; edit a score; run both calculators; delete with cascade; both
exports) covered the wiring.

## Known trade-offs

- Floats, not decimals, for scores and credits. Grade inputs have at most a
  tenth of a point of precision, doubles are exact for sums in that range
  for any realistic assignment count, and display rounding is explicit.
  A financial app would want `Decimal`; here it would add friction in the
  engine and the client components for no observable difference.
- `<details>` elements instead of modal dialogs for inline editing. No
  dialog state management, works without JavaScript, and keyboard/screen
  reader behavior comes free. The visual cost is acceptable for a personal
  tool.
- Forms post server actions and the page re-renders; there is no optimistic
  UI. For a one-person tool the round trip is imperceptible locally, and the
  what-if panel covers the one case where live feedback genuinely matters.
