import { getRequirementProgress } from "@/lib/data";
import {
  createRequirement,
  deleteRequirement,
  updateRequirement,
} from "@/lib/actions";
import { prisma } from "@/lib/db";
import { formatCredits } from "@/lib/format";
import { DeleteButton } from "@/components/DeleteButton";
import { ProgressBar } from "@/components/ProgressBar";
import { StatTile } from "@/components/StatTile";

export const dynamic = "force-dynamic";

export default async function DegreePage() {
  const [progress, raw] = await Promise.all([
    getRequirementProgress(),
    prisma.degreeRequirement.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
  ]);
  const byId = new Map(raw.map((r) => [r.id, r]));

  const requiredTotal = progress.reduce((sum, r) => sum + r.requiredCredits, 0);
  const appliedTotal = progress.reduce(
    (sum, r) => sum + Math.min(r.appliedCredits, r.requiredCredits),
    0
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Degree progress</h1>
        <p className="text-sm text-ink-soft">
          Requirements are fully configurable; set them to match your own
          program&apos;s audit. Only recorded passing grades and transfer
          credits are applied.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Overall progress">
        <StatTile
          label="Applied credits"
          value={formatCredits(appliedTotal)}
          detail={`of ${formatCredits(requiredTotal)} required`}
        />
        <StatTile
          label="Overall"
          value={requiredTotal > 0 ? `${Math.round((100 * appliedTotal) / requiredTotal)}%` : "—"}
        />
        <StatTile label="Requirement groups" value={String(progress.length)} />
      </section>

      <section className="space-y-4" aria-label="Requirements">
        {progress.map((r) => {
          const record = byId.get(r.id);
          return (
            <div key={r.id} className="card px-4 py-4">
              <div className="flex items-baseline justify-between pb-1">
                <h2 className="text-sm font-medium">{r.name}</h2>
                <span className="text-xs text-ink-soft">
                  {formatCredits(Math.min(r.appliedCredits, r.requiredCredits))} /{" "}
                  {formatCredits(r.requiredCredits)} credits
                  {r.appliedCredits > r.requiredCredits
                    ? ` (${formatCredits(r.appliedCredits - r.requiredCredits)} beyond)`
                    : ""}
                </span>
              </div>
              {r.description ? (
                <p className="pb-2 text-xs text-ink-soft">{r.description}</p>
              ) : null}
              <ProgressBar
                value={r.appliedCredits}
                max={r.requiredCredits}
                label={`${r.name} progress`}
              />
              {r.items.length > 0 ? (
                <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-3 text-xs text-ink-soft">
                  {r.items.map((item, i) => (
                    <li key={i}>
                      {item.label} ({formatCredits(item.credits)} cr
                      {item.kind === "transfer" ? ", transfer" : ""})
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pt-3 text-xs text-ink-soft">
                  Nothing applied yet. Attach courses or transfer credits to
                  this requirement from their own pages.
                </p>
              )}
              <details className="pt-3">
                <summary className="cursor-pointer text-xs text-ink-soft">
                  Edit requirement
                </summary>
                <div className="space-y-2 pt-2">
                  <form action={updateRequirement} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <label className="block text-xs text-ink-soft">
                      Name
                      <input name="name" defaultValue={r.name} required className="field mt-1 w-48" />
                    </label>
                    <label className="block text-xs text-ink-soft">
                      Description
                      <input
                        name="description"
                        defaultValue={r.description ?? ""}
                        className="field mt-1 w-64"
                      />
                    </label>
                    <label className="block text-xs text-ink-soft">
                      Required credits
                      <input
                        name="requiredCredits"
                        type="number"
                        min="0"
                        step="0.5"
                        defaultValue={r.requiredCredits}
                        required
                        className="field mt-1 w-24"
                      />
                    </label>
                    <label className="block text-xs text-ink-soft">
                      Sort order
                      <input
                        name="sortOrder"
                        type="number"
                        min="0"
                        step="1"
                        defaultValue={record?.sortOrder ?? 0}
                        className="field mt-1 w-20"
                      />
                    </label>
                    <button type="submit" className="btn btn-primary">Save</button>
                  </form>
                  <form action={deleteRequirement}>
                    <input type="hidden" name="id" value={r.id} />
                    <DeleteButton
                      label="Delete requirement"
                      confirmText={`Delete the ${r.name} requirement? Courses stay; they just lose the link.`}
                    />
                  </form>
                </div>
              </details>
            </div>
          );
        })}
      </section>

      <section className="card px-4 py-4" aria-label="Add a requirement">
        <h2 className="pb-3 text-sm font-medium">Add a requirement</h2>
        <form action={createRequirement} className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Name</span>
            <input name="name" required className="field w-56" placeholder="Upper-level electives" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Description (optional)</span>
            <input name="description" className="field w-72" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Required credits</span>
            <input
              name="requiredCredits"
              type="number"
              min="0"
              step="0.5"
              required
              className="field w-28"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Sort order</span>
            <input
              name="sortOrder"
              type="number"
              min="0"
              step="1"
              defaultValue="0"
              className="field w-24"
            />
          </label>
          <button type="submit" className="btn btn-primary">Add requirement</button>
        </form>
      </section>
    </div>
  );
}
