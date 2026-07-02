// Purpose: transparent, tunable priority score for a meeting.
// Factors are scored 0-5; weights are user-adjustable (published defaults).

export interface ScoreFactors {
  /** How many people are affected. */
  impactReach: number;
  /** Size of money involved. */
  budgetSize: number;
  /** Public-health / disaster / safety exposure. */
  topicRisk: number;
  /** Nearness to a vote (fewer days = higher). */
  imminence: number;
  /** Hardness to reverse the decision later. */
  reversibility: number;
}

export type FactorKey = keyof ScoreFactors;

/** User-tunable weight per factor (slider-backed). */
export type WeightProfile = Record<FactorKey, number>;

export interface Score {
  id: string;
  meetingId: string;
  factors: ScoreFactors;
  weightedTotal: number;
  /** Rule-based tags (keywords + committee type) driving initial scoring. */
  ruleTags: string[];
}
