import { describe, expect, it } from "vitest";
import { DEFAULT_SCALE, gradeLetter, letterFor, roundPercent } from "./scale";

describe("roundPercent", () => {
  it("NONE leaves the value untouched", () => {
    expect(roundPercent(89.4999, "NONE")).toBe(89.4999);
  });

  it("HALF_UP_WHOLE rounds 89.5 up to 90", () => {
    expect(roundPercent(89.5, "HALF_UP_WHOLE")).toBe(90);
  });

  it("HALF_UP_WHOLE rounds 89.49 down to 89", () => {
    expect(roundPercent(89.49, "HALF_UP_WHOLE")).toBe(89);
  });

  it("HALF_UP_TENTH rounds to one decimal", () => {
    expect(roundPercent(89.45, "HALF_UP_TENTH")).toBe(89.5);
    expect(roundPercent(89.44, "HALF_UP_TENTH")).toBe(89.4);
  });

  it("survives floating point noise at the boundary", () => {
    // 0.1 + 0.2 style noise: a value that is 89.5 mathematically but stored
    // slightly below it.
    const noisy = 89.5 - 1e-12;
    expect(roundPercent(noisy, "HALF_UP_WHOLE")).toBe(90);
  });
});

describe("letterFor", () => {
  it("picks the highest cutoff met", () => {
    expect(letterFor(90, DEFAULT_SCALE)?.letter).toBe("A");
    expect(letterFor(89.99, DEFAULT_SCALE)?.letter).toBe("B");
    expect(letterFor(0, DEFAULT_SCALE)?.letter).toBe("F");
  });

  it("cutoffs are inclusive", () => {
    expect(letterFor(80, DEFAULT_SCALE)?.letter).toBe("B");
  });

  it("returns null below every cutoff instead of guessing a letter", () => {
    const scale = [
      { letter: "A", minPercent: 90, gpaPoints: 4 },
      { letter: "B", minPercent: 80, gpaPoints: 3 },
    ];
    expect(letterFor(10, scale)).toBeNull();
  });

  it("uses the floor entry when one exists", () => {
    const scale = [
      { letter: "A", minPercent: 90, gpaPoints: 4 },
      { letter: "F", minPercent: 0, gpaPoints: 0 },
    ];
    expect(letterFor(10, scale)?.letter).toBe("F");
  });

  it("handles percentages above 100 (extra credit)", () => {
    expect(letterFor(105, DEFAULT_SCALE)?.letter).toBe("A");
  });

  it("returns null for an empty scale", () => {
    expect(letterFor(90, [])).toBeNull();
  });
});

describe("gradeLetter", () => {
  it("rounding can change the letter", () => {
    expect(gradeLetter(89.5, DEFAULT_SCALE, "NONE")?.letter).toBe("B");
    expect(gradeLetter(89.5, DEFAULT_SCALE, "HALF_UP_WHOLE")?.letter).toBe("A");
  });
});
