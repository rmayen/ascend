import { describe, expect, it } from "vitest";
import { requiredFinalScore, requiredFinalScorePerLetter } from "./finalExam";
import { DEFAULT_SCALE } from "./scale";
import type { CategoryInput } from "./types";

function course(opts: {
  otherPercent?: number | null;
  otherWeight?: number;
  finalWeight?: number;
}): CategoryInput[] {
  const categories: CategoryInput[] = [];
  if (opts.otherWeight !== undefined) {
    categories.push({
      id: "hw",
      name: "Homework",
      weight: opts.otherWeight,
      dropLowest: 0,
      isFinalExam: false,
      assignments:
        opts.otherPercent == null
          ? []
          : [
              {
                id: "hw1",
                name: "HW 1",
                pointsEarned: opts.otherPercent,
                pointsPossible: 100,
                isExtraCredit: false,
                isExcused: false,
              },
            ],
    });
  }
  categories.push({
    id: "final",
    name: "Final Exam",
    weight: opts.finalWeight ?? 0,
    dropLowest: 0,
    isFinalExam: true,
    assignments: [],
  });
  return categories;
}

describe("requiredFinalScore", () => {
  it("solves the standard case", () => {
    // 80% of the grade sits at 85%, final is 20%.
    // required = (90 - 85 * 0.8) / 0.2 = 110
    const r = requiredFinalScore(
      course({ otherPercent: 85, otherWeight: 80, finalWeight: 20 }),
      "EXCLUDED",
      90
    );
    expect(r.requiredPercent).toBeCloseTo(110, 10);
    expect(r.achievable).toBe(false);

    // required for 80: (80 - 68) / 0.2 = 60
    const r2 = requiredFinalScore(
      course({ otherPercent: 85, otherWeight: 80, finalWeight: 20 }),
      "EXCLUDED",
      80
    );
    expect(r2.requiredPercent).toBeCloseTo(60, 10);
    expect(r2.achievable).toBe(true);
    expect(r2.alreadySecured).toBe(false);
  });

  it("reports an already secured target", () => {
    const r = requiredFinalScore(
      course({ otherPercent: 98, otherWeight: 90, finalWeight: 10 }),
      "EXCLUDED",
      60
    );
    expect(r.requiredPercent).toBeLessThanOrEqual(0);
    expect(r.alreadySecured).toBe(true);
  });

  it("renormalizes around empty non-final categories", () => {
    // A 30%-weight project category with no grades yet is excluded, so the
    // final's effective share is 20 / (50 + 20).
    const categories = course({
      otherPercent: 70,
      otherWeight: 50,
      finalWeight: 20,
    });
    categories.push({
      id: "proj",
      name: "Projects",
      weight: 30,
      dropLowest: 0,
      isFinalExam: false,
      assignments: [],
    });
    const r = requiredFinalScore(categories, "EXCLUDED", 80);
    const w = 20 / 70;
    expect(r.finalWeightShare).toBeCloseTo(w, 10);
    expect(r.requiredPercent).toBeCloseTo((80 - 70 * (1 - w)) / w, 10);
  });

  it("is the whole grade when nothing else is graded", () => {
    const r = requiredFinalScore(
      course({ otherPercent: null, otherWeight: 40, finalWeight: 60 }),
      "EXCLUDED",
      75
    );
    expect(r.finalWeightShare).toBe(1);
    expect(r.requiredPercent).toBeCloseTo(75, 10);
  });

  it("cannot be computed without a final exam category weight", () => {
    const r = requiredFinalScore(
      course({ otherPercent: 85, otherWeight: 100, finalWeight: 0 }),
      "EXCLUDED",
      90
    );
    expect(r.requiredPercent).toBeNull();
  });

  it("respects the missing policy for other categories", () => {
    // One graded (100) and one missing assignment in a 80-weight category.
    const categories: CategoryInput[] = [
      {
        id: "hw",
        name: "Homework",
        weight: 80,
        dropLowest: 0,
        isFinalExam: false,
        assignments: [
          {
            id: "hw1",
            name: "HW 1",
            pointsEarned: 100,
            pointsPossible: 100,
            isExtraCredit: false,
            isExcused: false,
          },
          {
            id: "hw2",
            name: "HW 2",
            pointsEarned: null,
            pointsPossible: 100,
            isExtraCredit: false,
            isExcused: false,
          },
        ],
      },
      {
        id: "final",
        name: "Final",
        weight: 20,
        dropLowest: 0,
        isFinalExam: true,
        assignments: [],
      },
    ];
    const excluded = requiredFinalScore(categories, "EXCLUDED", 80);
    const zero = requiredFinalScore(categories, "ZERO", 80);
    expect(excluded.currentOtherPercent).toBe(100);
    expect(zero.currentOtherPercent).toBe(50);
    expect(zero.requiredPercent!).toBeGreaterThan(excluded.requiredPercent!);
  });
});

describe("requiredFinalScorePerLetter", () => {
  it("produces a row per letter above the floor, hardest first", () => {
    const rows = requiredFinalScorePerLetter(
      course({ otherPercent: 85, otherWeight: 80, finalWeight: 20 }),
      "EXCLUDED",
      DEFAULT_SCALE
    );
    expect(rows.map((r) => r.entry.letter)).toEqual(["A", "B", "C", "D"]);
    const required = rows.map((r) => r.requirement.requiredPercent!);
    for (let i = 1; i < required.length; i++) {
      expect(required[i]).toBeLessThan(required[i - 1]);
    }
  });
});
