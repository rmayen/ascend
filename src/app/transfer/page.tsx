import { prisma } from "@/lib/db";
import {
  createTransferCredit,
  deleteTransferCredit,
  updateTransferCredit,
} from "@/lib/actions";
import { formatCredits } from "@/lib/format";
import { DeleteButton } from "@/components/DeleteButton";
import { StatTile } from "@/components/StatTile";

export const dynamic = "force-dynamic";

export default async function TransferPage() {
  const [transfers, requirements] = await Promise.all([
    prisma.transferCredit.findMany({ orderBy: { courseCode: "asc" } }),
    prisma.degreeRequirement.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const totalCredits = transfers.reduce((sum, t) => sum + t.credits, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Transfer credits</h1>
        <p className="text-sm text-ink-soft">
          Credits earned at another institution. By default they count toward
          the degree but not the GPA.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:w-1/2" aria-label="Transfer summary">
        <StatTile label="Transfer credits" value={formatCredits(totalCredits)} />
        <StatTile label="Records" value={String(transfers.length)} />
      </section>

      <section className="card px-4 py-4" aria-label="Transfer credit records">
        {transfers.length === 0 ? (
          <p className="text-sm text-ink-soft">No transfer credits yet.</p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Institution</th>
                <th scope="col">Credits</th>
                <th scope="col">Transfers as</th>
                <th scope="col">GPA</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span className="font-medium">{t.courseCode}</span> {t.title}
                  </td>
                  <td>{t.institution}</td>
                  <td>{formatCredits(t.credits)}</td>
                  <td>{t.equivalentTo ?? "—"}</td>
                  <td className="text-xs text-ink-soft">
                    {t.countsTowardGpa
                      ? `counts (${t.gpaPoints ?? "?"} pts/cr)`
                      : "credits only"}
                  </td>
                  <td>
                    <details>
                      <summary className="cursor-pointer text-xs text-accent">Edit</summary>
                      <div className="space-y-2 pt-2">
                        <form
                          action={updateTransferCredit}
                          className="flex flex-wrap items-end gap-2"
                        >
                          <input type="hidden" name="id" value={t.id} />
                          <label className="block text-xs text-ink-soft">
                            Institution
                            <input
                              name="institution"
                              defaultValue={t.institution}
                              required
                              className="field mt-1 w-40"
                            />
                          </label>
                          <label className="block text-xs text-ink-soft">
                            Code
                            <input
                              name="courseCode"
                              defaultValue={t.courseCode}
                              required
                              className="field mt-1 w-24"
                            />
                          </label>
                          <label className="block text-xs text-ink-soft">
                            Title
                            <input
                              name="title"
                              defaultValue={t.title}
                              required
                              className="field mt-1 w-44"
                            />
                          </label>
                          <label className="block text-xs text-ink-soft">
                            Credits
                            <input
                              name="credits"
                              type="number"
                              min="0"
                              step="0.5"
                              defaultValue={t.credits}
                              required
                              className="field mt-1 w-20"
                            />
                          </label>
                          <label className="block text-xs text-ink-soft">
                            Transfers as
                            <input
                              name="equivalentTo"
                              defaultValue={t.equivalentTo ?? ""}
                              className="field mt-1 w-28"
                            />
                          </label>
                          <label className="block text-xs text-ink-soft">
                            Requirement
                            <select
                              name="requirementId"
                              className="field mt-1 w-40"
                              defaultValue={t.requirementId ?? ""}
                            >
                              <option value="">None</option>
                              {requirements.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="flex items-center gap-1 pb-2 text-xs">
                            <input
                              type="checkbox"
                              name="countsTowardGpa"
                              defaultChecked={t.countsTowardGpa}
                            />
                            Counts toward GPA
                          </label>
                          <label className="block text-xs text-ink-soft">
                            Points/credit
                            <input
                              name="gpaPoints"
                              type="number"
                              min="0"
                              max="20"
                              step="0.1"
                              defaultValue={t.gpaPoints ?? ""}
                              className="field mt-1 w-20"
                            />
                          </label>
                          <button type="submit" className="btn btn-primary">Save</button>
                        </form>
                        <form action={deleteTransferCredit}>
                          <input type="hidden" name="id" value={t.id} />
                          <DeleteButton
                            label="Delete record"
                            confirmText={`Delete ${t.courseCode} from ${t.institution}?`}
                          />
                        </form>
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card px-4 py-4" aria-label="Add a transfer credit">
        <h2 className="pb-3 text-sm font-medium">Add a transfer credit</h2>
        <form
          action={createTransferCredit}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Institution</span>
            <input name="institution" required className="field" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Course code</span>
            <input name="courseCode" required className="field" placeholder="MATH 151" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Title</span>
            <input name="title" required className="field" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Credits</span>
            <input
              name="credits"
              type="number"
              min="0"
              step="0.5"
              defaultValue="3"
              required
              className="field"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">
              Transfers as (optional)
            </span>
            <input name="equivalentTo" className="field" placeholder="CS 201" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-ink-soft">Requirement</span>
            <select name="requirementId" className="field" defaultValue="">
              <option value="">None</option>
              {requirements.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" className="btn btn-primary">Add transfer credit</button>
          </div>
        </form>
      </section>
    </div>
  );
}
