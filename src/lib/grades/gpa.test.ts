import { describe, expect, it } from "vitest";
import {
  computeCumulative,
  computeGpa,
  formatGpa,
  pointsForLetter,
  type GpaCourseInput,
  type TransferCreditInput,
} from "./gpa";
import { DEFAULT_SCALE } from "./scale";

function gpaCourse(partial: Partial<GpaCourseInput>): GpaCourseInput {
  return {
    id: partial.id ?? "c",
    credits: partial.credits ?? 3,
    letter: partial.letter ?? null,
    countsTowardGpa: partial.countsTowardGpa ?? true,
    scale: partial.scale ?? DEFAULT_SCALE,
  };
}

describe("computeGpa", () => {
  it("weights by credits", () => {
    const r = computeGpa([
      gpaCourse({ letter: "A", credits: 4 }),
      gpaCourse({ letter: "C", credits: 2 }),
    ]);
    // (4*4 + 2*2) / 6
    expect(r.gpa).toBeCloseTo(20 / 6, 10);
    expect(r.earnedCredits).toBe(6);
    expect(r.attemptedCredits).toBe(6);
  });

  it("skips ungraded courses", () => {
    const r = computeGpa([
      gpaCourse({ letter: "B", credits: 3 }),
      gpaCourse({ letter: null, credits: 3 }),
    ]);
    expect(r.gpa).toBe(3);
    expect(r.attemptedCredits).toBe(3);
  });

  it("F attempts credits without earning them", () => {
    const r = computeGpa([gpaCourse({ letter: "F", credits: 3 })]);
    expect(r.gpa).toBe(0);
    expect(r.earnedCredits).toBe(0);
    expect(r.attemptedCredits).toBe(3);
  });

  it("pass/fail earns credits without touching the GPA", () => {
    const r = computeGpa([
      gpaCourse({ letter: "A", credits: 3 }),
      gpaCourse({ letter: "P", credits: 1, countsTowardGpa: false }),
    ]);
    expect(r.gpa).toBe(4);
    expect(r.gpaCredits).toBe(3);
    expect(r.earnedCredits).toBe(4);
  });

  it("uses the course's own scale", () => {
    const strict = [
      { letter: "A", minPercent: 95, gpaPoints: 4 },
      { letter: "B", minPercent: 85, gpaPoints: 2.5 },
      { letter: "F", minPercent: 0, gpaPoints: 0 },
    ];
    const r = computeGpa([gpaCourse({ letter: "B", scale: strict })]);
    expect(r.gpa).toBe(2.5);
  });

  it("skips letters unknown to the scale instead of guessing", () => {
    const r = computeGpa([
      gpaCourse({ letter: "A", credits: 3 }),
      gpaCourse({ letter: "W", credits: 3 }), // withdrawal, not on scale
    ]);
    expect(r.gpa).toBe(4);
    expect(r.gpaCredits).toBe(3);
  });

  it("returns null with no GPA-bearing credits", () => {
    expect(computeGpa([]).gpa).toBeNull();
  });
});

describe("computeCumulative", () => {
  const transfer = (p: Partial<TransferCreditInput>): TransferCreditInput => ({
    id: p.id ?? "t",
    credits: p.credits ?? 3,
    countsTowardGpa: p.countsTowardGpa ?? false,
    gpaPoints: p.gpaPoints ?? null,
  });

  it("transfer credits add earned credits but not GPA by default", () => {
    const r = computeCumulative(
      [gpaCourse({ letter: "B", credits: 3 })],
      [transfer({ credits: 30 })]
    );
    expect(r.gpa).toBe(3);
    expect(r.earnedCredits).toBe(33);
  });

  it("transfer credits can count toward GPA when explicitly configured", () => {
    const r = computeCumulative(
      [gpaCourse({ letter: "B", credits: 3 })],
      [transfer({ credits: 3, countsTowardGpa: true, gpaPoints: 4 })]
    );
    expect(r.gpa).toBeCloseTo(3.5, 10);
  });
});

describe("pointsForLetter", () => {
  it("is case-insensitive", () => {
    expect(pointsForLetter("a", DEFAULT_SCALE)).toBe(4);
  });
  it("returns null for unknown letters", () => {
    expect(pointsForLetter("Z", DEFAULT_SCALE)).toBeNull();
  });
});

describe("formatGpa", () => {
  it("rounds half-up to two decimals", () => {
    expect(formatGpa(3.995)).toBe("4.00");
    expect(formatGpa(3.994)).toBe("3.99");
    expect(formatGpa(null)).toBe("—");
  });
});
