// Purpose: single source of truth for factor display order + labels, shared by
// the score meter and the weight-tuning controls so they never drift apart.
import type { FactorKey } from '@kc/types'

export const FACTOR_ORDER: readonly FactorKey[] = [
  'impactReach',
  'budgetSize',
  'topicRisk',
  'imminence',
  'reversibility',
]

export const FACTOR_LABELS: Record<FactorKey, string> = {
  impactReach: 'Impact Reach',
  budgetSize: 'Budget Size',
  topicRisk: 'Topic Risk',
  imminence: 'Imminence',
  reversibility: 'Reversibility',
}

/** Max possible weighted total given a weight profile (every factor at 5). */
export function maxWeightedTotal(weights: Record<FactorKey, number>): number {
  return FACTOR_ORDER.reduce((sum, key) => sum + 5 * weights[key], 0)
}
