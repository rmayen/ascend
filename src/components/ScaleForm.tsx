"use client";

import { useActionState } from "react";
import { createScale, updateScale, type ActionState } from "@/lib/actions";
import { ScaleEditor, type ScaleRow } from "@/components/ScaleEditor";

/** Create or edit a grading scale with inline validation feedback. */
export function ScaleForm({
  id,
  name,
  initial,
  namePlaceholder,
}: {
  id?: string;
  name?: string;
  initial: ScaleRow[];
  namePlaceholder?: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    id ? updateScale : createScale,
    null
  );

  return (
    <form action={formAction} className="space-y-3">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <label className="block text-sm sm:w-72">
        <span className="mb-1 block text-xs text-ink-soft">Name</span>
        <input
          name="name"
          required
          className="field"
          defaultValue={state?.values?.name ?? name}
          placeholder={namePlaceholder}
        />
      </label>
      <ScaleEditor initial={initial} />
      {state?.error ? (
        <p className="text-xs text-critical" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
