"use client";

import { useState } from "react";
import {
  requiredFinalScore,
  requiredFinalScorePerLetter,
  type CategoryInput,
  type MissingPolicy,
  type ScaleEntry,
} from "@/lib/grades";

export function FinalExamCalculator({
  categories,
  missingPolicy,
  scale,
}: {
  categories: CategoryInput[];
  missingPolicy: MissingPolicy;
  scale: ScaleEntry[];
}) {
  const [target, setTarget] = useState("90");

  const finalCategories = categories.filter((c) => c.isFinalExam);
  if (finalCategories.length === 0) {
    return (
      <p className="text-sm text-ink-soft">
        Mark a category as the final exam (in its settings) to use this
        calculator.
      </p>
    );
  }

  const finalHasGrades = finalCategories.some((c) =>
    c.assignments.some((a) => a.pointsEarned !== null && !a.isExcused)
  );

  const targetNumber = Number(target);
  const custom =
    target.trim() !== "" && Number.isFinite(targetNumber)
      ? requiredFinalScore(categories, missingPolicy, targetNumber)
      : null;
  const perLetter = requiredFinalScorePerLetter(categories, missingPolicy, scale);

  const describe = (required: number | null) => {
    if (required === null) return "n/a";
    if (required <= 0) return "already secured";
    if (required > 100) return `${required.toFixed(1)}% (not achievable without extra credit)`;
    return `${required.toFixed(1)}%`;
  };

  return (
    <div className="space-y-3">
      {finalHasGrades ? (
        <p className="rounded-md bg-page px-3 py-2 text-xs text-ink-soft">
          The final exam category already has scores. This calculator ignores
          them and answers for the category as a whole.
        </p>
      ) : null}
      <table className="table-base">
        <caption className="sr-only">
          Final exam score needed for each letter grade
        </caption>
        <thead>
          <tr>
            <th scope="col">To earn</th>
            <th scope="col">Course target</th>
            <th scope="col">Needed on final</th>
          </tr>
        </thead>
        <tbody>
          {perLetter.map(({ entry, requirement }) => (
            <tr key={entry.letter}>
              <td className="font-medium">{entry.letter}</td>
              <td>{entry.minPercent}%</td>
              <td>{describe(requirement.requiredPercent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-ink-soft">
            Custom target (%)
          </span>
          <input
            type="number"
            className="field w-28"
            value={target}
            min={0}
            max={200}
            step="0.1"
            onChange={(e) => setTarget(e.target.value)}
          />
        </label>
        <p className="pb-1.5 text-sm" aria-live="polite">
          {custom
            ? custom.requiredPercent === null
              ? "The final exam category has no weight, so no score can be computed."
              : `Needed on the final: ${describe(custom.requiredPercent)}`
            : "Enter a target percentage."}
        </p>
      </div>
      {custom?.finalWeightShare != null ? (
        <p className="text-xs text-ink-soft">
          The final currently counts for{" "}
          {(custom.finalWeightShare * 100).toFixed(1)}% of the grade
          {custom.currentOtherPercent !== null
            ? `; everything else averages ${custom.currentOtherPercent.toFixed(1)}%.`
            : "; nothing else is graded yet."}
        </p>
      ) : null}
    </div>
  );
}
