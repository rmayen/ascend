import { prisma } from "@/lib/db";
import { createScale, deleteScale, setDefaultScale, updateScale } from "@/lib/actions";
import { DeleteButton } from "@/components/DeleteButton";
import { ScaleEditor } from "@/components/ScaleEditor";

export const dynamic = "force-dynamic";

export default async function ScalesPage() {
  const scales = await prisma.gradingScale.findMany({
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    include: {
      entries: { orderBy: { minPercent: "desc" } },
      _count: { select: { courses: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Grading scales</h1>
        <p className="text-sm text-ink-soft">
          Letter cutoffs and GPA points. Scales are yours to define; none of
          them represents an official university policy.
        </p>
      </header>

      {scales.map((scale) => (
        <section key={scale.id} className="card px-4 py-4" aria-label={scale.name}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="text-sm font-medium">
              {scale.name}
              {scale.isDefault ? (
                <span className="ml-2 rounded-full bg-page px-2 py-0.5 text-xs text-ink-soft">
                  default
                </span>
              ) : null}
              <span className="ml-2 text-xs font-normal text-ink-soft">
                used by {scale._count.courses} course{scale._count.courses === 1 ? "" : "s"}
              </span>
            </h2>
            <div className="flex gap-2">
              {!scale.isDefault ? (
                <form action={setDefaultScale}>
                  <input type="hidden" name="id" value={scale.id} />
                  <button type="submit" className="btn btn-secondary">
                    Make default
                  </button>
                </form>
              ) : null}
              <form action={deleteScale}>
                <input type="hidden" name="id" value={scale.id} />
                <DeleteButton
                  label="Delete"
                  confirmText={`Delete the ${scale.name} scale? Courses using it fall back to the default.`}
                />
              </form>
            </div>
          </div>
          <form action={updateScale}>
            <input type="hidden" name="id" value={scale.id} />
            <label className="mb-3 block text-sm sm:w-72">
              <span className="mb-1 block text-xs text-ink-soft">Name</span>
              <input name="name" defaultValue={scale.name} required className="field" />
            </label>
            <ScaleEditor
              initial={scale.entries.map((e) => ({
                letter: e.letter,
                minPercent: e.minPercent,
                gpaPoints: e.gpaPoints,
              }))}
            />
          </form>
        </section>
      ))}

      <section className="card px-4 py-4" aria-label="Add a scale">
        <h2 className="pb-3 text-sm font-medium">Add a scale</h2>
        <form action={createScale} className="space-y-3">
          <label className="block text-sm sm:w-72">
            <span className="mb-1 block text-xs text-ink-soft">Name</span>
            <input name="name" required className="field" placeholder="Strict 7-point scale" />
          </label>
          <ScaleEditor
            initial={[
              { letter: "A", minPercent: 90, gpaPoints: 4 },
              { letter: "B", minPercent: 80, gpaPoints: 3 },
              { letter: "C", minPercent: 70, gpaPoints: 2 },
              { letter: "D", minPercent: 60, gpaPoints: 1 },
              { letter: "F", minPercent: 0, gpaPoints: 0 },
            ]}
          />
        </form>
      </section>
    </div>
  );
}
