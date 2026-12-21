"use client";

import { useActionState } from "react";
import { createSemester, updateSemester, type ActionState } from "@/lib/actions";

/**
 * Create or edit a semester with inline validation feedback. Validation
 * failures come back as state instead of throwing, so the inputs keep their
 * values and the message appears next to the form.
 */
export function SemesterForm({
  id,
  defaults,
}: {
  id?: string;
  defaults?: { name: string; startDate: string; endDate: string };
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    id ? updateSemester : createSemester,
    null
  );
  // After a failed submit, restore what the user typed.
  const v = state?.values;

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        {id ? <input type="hidden" name="id" value={id} /> : null}
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-ink-soft">Name</span>
          <input
            name="name"
            required
            className="field w-44"
            placeholder="Spring 2026"
            defaultValue={v?.name ?? defaults?.name}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-ink-soft">Start</span>
          <input
            name="startDate"
            type="date"
            required
            className="field w-40"
            defaultValue={v?.startDate ?? defaults?.startDate}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-ink-soft">End</span>
          <input
            name="endDate"
            type="date"
            required
            className="field w-40"
            defaultValue={v?.endDate ?? defaults?.endDate}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {id ? "Save" : "Add semester"}
        </button>
      </div>
      {state?.error ? (
        <p className="text-xs text-critical" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
