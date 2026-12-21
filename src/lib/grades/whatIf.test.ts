import { describe, expect, it } from "vitest";
import { projectGrade } from "./whatIf";
import type { CategoryInput } from "./types";

const categories: CategoryInput[] = [
  {
    id: "hw",
    name: "Homework",
    weight: 50,
    dropLowest: 0,
    isFinalExam: false,
    assignments: [
      {
        id: "hw1",
        name: "HW 1",
        pointsEarned: 80,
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
    weight: 50,
    dropLowest: 0,
    isFinalExam: true,
    assignments: [
      {
        id: "f1",
        name: "Final Exam",
        pointsEarned: null,
        pointsPossible: 200,
        isExtraCredit: false,
        isExcused: false,
      },
    ],
  },
];

describe("projectGrade", () => {
  it("fills in hypothetical scores for ungraded work", () => {
    const r = projectGrade(categories, "EXCLUDED", { hw2: 100, f1: 150 });
    // HW: 180/200 = 90, Final: 150/200 = 75 -> 82.5
    expect(r.percent).toBeCloseTo(82.5, 10);
  });

  it("can override an existing grade", () => {
    const r = projectGrade(categories, "EXCLUDED", { hw1: 100 });
    expect(r.percent).toBe(100);
  });

  it("can un-grade an assignment with a null override", () => {
    const r = projectGrade(categories, "EXCLUDED", { hw1: null });
    expect(r.percent).toBeNull();
  });

  it("does not mutate the inputs", () => {
    projectGrade(categories, "EXCLUDED", { hw1: 0, hw2: 0, f1: 0 });
    expect(categories[0].assignments[0].pointsEarned).toBe(80);
    expect(categories[1].assignments[0].pointsEarned).toBeNull();
  });

  it("baseline without overrides matches the current grade", () => {
    const r = projectGrade(categories, "EXCLUDED", {});
    expect(r.percent).toBe(80);
  });
});
