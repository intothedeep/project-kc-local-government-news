// Purpose: published default weights. Users override per profile via sliders.
// Topic risk and reversibility are weighted highest — irreversible, high-risk
// decisions deserve the most watchdog attention (_docs/plan.md).

import type { WeightProfile } from "@kc/types";

export const DEFAULT_WEIGHTS: WeightProfile = {
  impactReach: 1,
  budgetSize: 1,
  topicRisk: 1.5,
  imminence: 1,
  reversibility: 1.25,
};
