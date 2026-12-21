import { describe, expect, it } from "vitest";
import { computeCourseGrade, scoreCategory } from "./weighted";
import type { AssignmentInput, CategoryInput } from "./types";

let nextId = 0;
function assignment(partial: Partial<AssignmentInput>): AssignmentInput {
  return {
    id: partial.id ?? `a${nextId++}`,
    name: partial.name ?? "Assignment",
    pointsEarned: partial.pointsEarned ?? null,
    pointsPossible: partial.pointsPossible ?? 100,
    isExtraCredit: partial.isExtraCredit ?? false,
    isExcused: partial.isExcused ?? false,
  };
}

function category(partial: Partial<CategoryInput>): CategoryInput {
  return {
    id: partial.id ?? `c${nextId++}`,
    name: partial.name ?? "Category",
    weight: partial.weight ?? 100,
    dropLowest: partial.dropLowest ?? 0,
    isFinalExam: partial.isFinalExam ?? false,
    assignments: partial.assignments ?? [],
  };
}

describe("scoreCategory", () => {
  it("computes a points-based percentage", () => {
    const r = scoreCategory(
      category({
        assignments: [
          assignment({ pointsEarned: 18, pointsPossible: 20 }),
          assignment({ pointsEarned: 7, pointsPossible: 10 }),
        ],
      }),
      "EXCLUDED"
    );
    expect(r.percent).toBeCloseTo((100 * 25) / 30, 10);
  });

  it("returns null when nothing is gradable", () => {
    const r = scoreCategory(
      category({ assignments: [assignment({ pointsEarned: null })] }),
      "EXCLUDED"
    );
    expect(r.percent).toBeNull();
  });

  it("ignores ungraded work under EXCLUDED", () => {
    const r = scoreCategory(
      category({
        assignments: [
          assignment({ pointsEarned: 90, pointsPossible: 100 }),
          assignment({ pointsEarned: null, pointsPossible: 100 }),
        ],
      }),
      "EXCLUDED"
    );
    expect(r.percent).toBe(90);
  });

  it("counts ungraded work as zero under ZERO", () => {
    const r = scoreCategory(
      category({
        assignments: [
          assignment({ pointsEarned: 90, pointsPossible: 100 }),
          assignment({ pointsEarned: null, pointsPossible: 100 }),
        ],
      }),
      "ZERO"
    );
    expect(r.percent).toBe(45);
  });

  it("removes excused assignments entirely under both policies", () => {
    for (const policy of ["EXCLUDED", "ZERO"] as const) {
      const r = scoreCategory(
        category({
          assignments: [
            assignment({ pointsEarned: 80, pointsPossible: 100 }),
            assignment({ pointsEarned: null, pointsPossible: 100, isExcused: true }),
            assignment({ pointsEarned: 10, pointsPossible: 100, isExcused: true }),
          ],
        }),
        policy
      );
      expect(r.percent).toBe(80);
    }
  });

  describe("drop lowest", () => {
    it("drops the lowest ratio, not the lowest raw score", () => {
      const low = assignment({ id: "low", pointsEarned: 5, pointsPossible: 10 }); // 50%
      const high = assignment({ id: "high", pointsEarned: 40, pointsPossible: 50 }); // 80%
      const r = scoreCategory(
        category({ dropLowest: 1, assignments: [low, high] }),
        "EXCLUDED"
      );
      expect(r.droppedAssignmentIds).toEqual(["low"]);
      expect(r.percent).toBe(80);
    });

    it("never drops the last remaining assignment", () => {
      const r = scoreCategory(
        category({
          dropLowest: 5,
          assignments: [assignment({ pointsEarned: 60, pointsPossible: 100 })],
        }),
        "EXCLUDED"
      );
      expect(r.percent).toBe(60);
      expect(r.droppedAssignmentIds).toHaveLength(0);
    });

    it("can drop a missing-as-zero assignment under ZERO", () => {
      const missing = assignment({ id: "m", pointsEarned: null });
      const graded = assignment({ id: "g", pointsEarned: 85 });
      const r = scoreCategory(
        category({ dropLowest: 1, assignments: [missing, graded] }),
        "ZERO"
      );
      expect(r.droppedAssignmentIds).toEqual(["m"]);
      expect(r.percent).toBe(85);
    });

    it("never drops extra credit", () => {
      const r = scoreCategory(
        category({
          dropLowest: 1,
          assignments: [
            assignment({ id: "ec", pointsEarned: 1, pointsPossible: 10, isExtraCredit: true }),
            assignment({ id: "a", pointsEarned: 50, pointsPossible: 100 }),
            assignment({ id: "b", pointsEarned: 90, pointsPossible: 100 }),
          ],
        }),
        "EXCLUDED"
      );
      expect(r.droppedAssignmentIds).toEqual(["a"]);
      // (90 + 1) / 100
      expect(r.percent).toBe(91);
    });
  });

  describe("extra credit", () => {
    it("adds earned points without adding possible points", () => {
      const r = scoreCategory(
        category({
          assignments: [
            assignment({ pointsEarned: 80, pointsPossible: 100 }),
            assignment({ pointsEarned: 5, pointsPossible: 0, isExtraCredit: true }),
          ],
        }),
        "EXCLUDED"
      );
      expect(r.percent).toBe(85);
    });

    it("can push a category above 100%", () => {
      const r = scoreCategory(
        category({
          assignments: [
            assignment({ pointsEarned: 100, pointsPossible: 100 }),
            assignment({ pointsEarned: 10, pointsPossible: 10, isExtraCredit: true }),
          ],
        }),
        "EXCLUDED"
      );
      expect(r.percent).toBe(110);
    });

    it("ignores ungraded extra credit even under ZERO", () => {
      const r = scoreCategory(
        category({
          assignments: [
            assignment({ pointsEarned: 80, pointsPossible: 100 }),
            assignment({ pointsEarned: null, pointsPossible: 10, isExtraCredit: true }),
          ],
        }),
        "ZERO"
      );
      expect(r.percent).toBe(80);
    });

    it("extra credit alone cannot produce a percentage", () => {
      const r = scoreCategory(
        category({
          assignments: [
            assignment({ pointsEarned: 5, pointsPossible: 0, isExtraCredit: true }),
          ],
        }),
        "EXCLUDED"
      );
      expect(r.percent).toBeNull();
    });
  });
});

describe("computeCourseGrade", () => {
  it("weights categories by their configured share", () => {
    const r = computeCourseGrade(
      [
        category({
          weight: 60,
          assignments: [assignment({ pointsEarned: 90, pointsPossible: 100 })],
        }),
        category({
          weight: 40,
          assignments: [assignment({ pointsEarned: 70, pointsPossible: 100 })],
        }),
      ],
      "EXCLUDED"
    );
    expect(r.percent).toBeCloseTo(0.6 * 90 + 0.4 * 70, 10);
  });

  it("renormalizes when a category has no data yet", () => {
    const r = computeCourseGrade(
      [
        category({
          weight: 60,
          assignments: [assignment({ pointsEarned: 90, pointsPossible: 100 })],
        }),
        category({ weight: 40, assignments: [] }), // final exam not given yet
      ],
      "EXCLUDED"
    );
    expect(r.percent).toBe(90);
    expect(r.activeWeight).toBe(60);
    expect(r.totalWeight).toBe(100);
  });

  it("treats weights as relative shares when they do not sum to 100", () => {
    const r = computeCourseGrade(
      [
        category({
          weight: 2,
          assignments: [assignment({ pointsEarned: 100, pointsPossible: 100 })],
        }),
        category({
          weight: 1,
          assignments: [assignment({ pointsEarned: 70, pointsPossible: 100 })],
        }),
      ],
      "EXCLUDED"
    );
    expect(r.percent).toBeCloseTo(90, 10);
  });

  it("returns null when no category has data", () => {
    const r = computeCourseGrade([category({ assignments: [] })], "EXCLUDED");
    expect(r.percent).toBeNull();
  });

  it("ignores zero-weight categories in the course grade", () => {
    const r = computeCourseGrade(
      [
        category({
          weight: 0,
          assignments: [assignment({ pointsEarned: 10, pointsPossible: 100 })],
        }),
        category({
          weight: 100,
          assignments: [assignment({ pointsEarned: 95, pointsPossible: 100 })],
        }),
      ],
      "EXCLUDED"
    );
    expect(r.percent).toBe(95);
  });
});
