"use client";

import { useMemo, useState } from "react";
import {
  computeCourseGrade,
  gradeLetter,
  projectGrade,
  type CategoryInput,
  type MissingPolicy,
  type RoundingRule,
  type ScaleEntry,
} from "@/lib/grades";
import { formatPercent } from "@/lib/format";

/**
 * Live what-if projection. Overrides are kept in local state only; nothing is
 * saved. Inputs are hypothetical points earned per assignment.
 */
export function WhatIfPanel({
  categories,
  missingPolicy,
  scale,
  rounding,
}: {
  categories: CategoryInput[];
  missingPolicy: MissingPolicy;
  scale: ScaleEntry[];
  rounding: RoundingRule;
}) {
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const overrides = useMemo(() => {
    const out: Record<string, number | null> = {};
    for (const [id, raw] of Object.entries(inputs)) {
      if (raw.trim() === "") continue; // untouched / cleared -> keep real value
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0) out[id] = n;
    }
    return out;
  }, [inputs]);

  const current = computeCourseGrade(categories, missingPolicy);
  const projected = projectGrade(categories, missingPolicy, overrides);
  const currentLetter =
    current.percent !== null ? gradeLetter(current.percent, scale, rounding) : null;
  const projectedLetter =
    projected.percent !== null
      ? gradeLetter(projected.percent, scale, rounding)
      : null;

  const hasOverrides = Object.keys(overrides).length > 0;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">
        Type hypothetical scores to see where the course grade would land.
        Nothing here is saved.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {categories.map((category) => (
          <fieldset key={category.id} className="card px-4 py-3">
            <legend className="sr-only">{category.name}</legend>
            <p className="pb-2 text-sm font-medium">
              {category.name}{" "}
              <span className="text-xs font-normal text-ink-soft">
                ({category.weight}% weight)
              </span>
            </p>
            {category.assignments.filter((a) => !a.isExcused).length === 0 ? (
              <p className="text-xs text-ink-soft">No assignments.</p>
            ) : (
              <ul className="space-y-1.5">
                {category.assignments
                  .filter((a) => !a.isExcused)
                  .map((a) => (
                    <li key={a.id} className="flex items-center gap-2 text-sm">
                      <label htmlFor={`whatif-${a.id}`} className="min-w-0 flex-1 truncate">
                        {a.name}
                        {a.isExtraCredit ? (
                          <span className="text-xs text-ink-soft"> (extra credit)</span>
                        ) : null}
                      </label>
                      <input
                        id={`whatif-${a.id}`}
                        type="number"
                        min={0}
                        step="0.1"
                        inputMode="decimal"
                        className="field w-20"
                        placeholder={
                          a.pointsEarned !== null ? String(a.pointsEarned) : "—"
                        }
                        value={inputs[a.id] ?? ""}
                        onChange={(e) =>
                          setInputs((prev) => ({ ...prev, [a.id]: e.target.value }))
                        }
                      />
                      <span className="w-12 text-xs text-ink-soft">
                        / {a.pointsPossible}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </fieldset>
        ))}
      </div>
      <div
        className="card flex flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3"
        aria-live="polite"
      >
        <div>
          <p className="text-xs text-ink-soft">Current grade</p>
          <p className="text-lg font-semibold">
            {formatPercent(current.percent)}
            {currentLetter ? ` (${currentLetter.letter})` : ""}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-soft">Projected grade</p>
          <p className="text-lg font-semibold">
            {formatPercent(projected.percent)}
            {projectedLetter ? ` (${projectedLetter.letter})` : ""}
          </p>
        </div>
        {hasOverrides ? (
          <button
            type="button"
            className="btn btn-secondary ml-auto"
            onClick={() => setInputs({})}
          >
            Reset
          </button>
        ) : (
          <p className="ml-auto text-xs text-ink-soft">No hypothetical scores yet.</p>
        )}
      </div>
    </div>
  );
}
