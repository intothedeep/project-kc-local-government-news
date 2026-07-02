import { describe, expect, it } from "vitest";
import type { ScoreFactors } from "@kc/types";
import { computeWeightedScore } from "./score-meeting";
import { DEFAULT_WEIGHTS } from "./weights";

const zero: ScoreFactors = {
  impactReach: 0,
  budgetSize: 0,
  topicRisk: 0,
  imminence: 0,
  reversibility: 0,
};

describe("computeWeightedScore", () => {
  it("returns 0 when every factor is 0", () => {
    expect(computeWeightedScore(zero, DEFAULT_WEIGHTS)).toBe(0);
  });

  it("applies weights per factor", () => {
    // only topicRisk=2, weight 1.5 → 3
    const factors: ScoreFactors = { ...zero, topicRisk: 2 };
    expect(computeWeightedScore(factors, DEFAULT_WEIGHTS)).toBe(3);
  });

  it("sums all weighted factors", () => {
    const factors: ScoreFactors = {
      impactReach: 1, // *1    = 1
      budgetSize: 1, //  *1    = 1
      topicRisk: 1, //   *1.5  = 1.5
      imminence: 1, //   *1    = 1
      reversibility: 1, // *1.25 = 1.25
    };
    expect(computeWeightedScore(factors, DEFAULT_WEIGHTS)).toBe(5.75);
  });
});
