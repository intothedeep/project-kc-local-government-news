// Purpose: pure priority scoring. Deterministic: same factors + weights → same
// total. No side effects, no hidden state (functional core).

import type { FactorKey, ScoreFactors, WeightProfile } from "@kc/types";

const FACTOR_KEYS: readonly FactorKey[] = [
  "impactReach",
  "budgetSize",
  "topicRisk",
  "imminence",
  "reversibility",
];

/** Weighted sum of the 0-5 factor scores. */
export function computeWeightedScore(
  factors: ScoreFactors,
  weights: WeightProfile,
): number {
  return FACTOR_KEYS.reduce(
    (total, key) => total + factors[key] * weights[key],
    0,
  );
}
