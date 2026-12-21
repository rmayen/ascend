"use client";

import { useState } from "react";

export interface ScaleRow {
  letter: string;
  minPercent: number;
  gpaPoints: number;
}

/**
 * Editable rows for a grading scale. The rows are serialized to JSON in a
 * hidden field; the enclosing form decides which server action receives it.
 */
export function ScaleEditor({ initial }: { initial: ScaleRow[] }) {
  const [rows, setRows] = useState<ScaleRow[]>(
    initial.length > 0 ? initial : [{ letter: "A", minPercent: 90, gpaPoints: 4 }]
  );

  const update = (i: number, patch: Partial<ScaleRow>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const sorted = [...rows].sort((a, b) => b.minPercent - a.minPercent);
  const problems: string[] = [];
  if (rows.some((r) => r.letter.trim().length === 0)) {
    problems.push("Every row needs a letter.");
  }
  if (!rows.some((r) => r.minPercent === 0)) {
    problems.push("Add a floor row with minimum percent 0 (usually F).");
  }
  if (
    new Set(rows.map((r) => r.letter.trim().toUpperCase())).size < rows.length
  ) {
    problems.push("Each letter can appear only once.");
  }
  const valid = problems.length === 0;

  return (
    <div className="space-y-2">
      <input type="hidden" name="entries" value={JSON.stringify(sorted)} />
      <table className="table-base">
        <thead>
          <tr>
            <th scope="col">Letter</th>
            <th scope="col">Min %</th>
            <th scope="col">GPA points</th>
            <th scope="col">
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <input
                  aria-label={`Letter for row ${i + 1}`}
                  className="field w-20"
                  value={r.letter}
                  onChange={(e) => update(i, { letter: e.target.value })}
                />
              </td>
              <td>
                <input
                  aria-label={`Minimum percent for row ${i + 1}`}
                  type="number"
                  min={0}
                  max={200}
                  step="0.1"
                  className="field w-24"
                  value={r.minPercent}
                  onChange={(e) => update(i, { minPercent: Number(e.target.value) })}
                />
              </td>
              <td>
                <input
                  aria-label={`GPA points for row ${i + 1}`}
                  type="number"
                  min={0}
                  max={20}
                  step="0.1"
                  className="field w-24"
                  value={r.gpaPoints}
                  onChange={(e) => update(i, { gpaPoints: Number(e.target.value) })}
                />
              </td>
              <td>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            setRows((prev) => [...prev, { letter: "", minPercent: 0, gpaPoints: 0 }])
          }
        >
          Add row
        </button>
        <button type="submit" className="btn btn-primary" disabled={!valid}>
          Save scale
        </button>
      </div>
      {problems.length > 0 ? (
        <ul className="space-y-0.5 text-xs text-critical" role="alert">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
