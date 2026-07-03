// Purpose: transparent priority score breakdown — shows each factor 0–5 as a
// labeled bar plus the weighted total and rule tags. Transparency is a hard
// product requirement (2021 review + plan.md: users tune weights via sliders).
// Pure display component; no state, no side effects.
import type { BriefingScore } from '@/types/briefing'
import type { ScoreFactors } from '@kc/types'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

const FACTOR_LABELS: Record<keyof ScoreFactors, string> = {
  impactReach: 'Impact Reach',
  budgetSize: 'Budget Size',
  topicRisk: 'Topic Risk',
  imminence: 'Imminence',
  reversibility: 'Reversibility',
}

const FACTOR_ORDER: (keyof ScoreFactors)[] = [
  'impactReach',
  'budgetSize',
  'topicRisk',
  'imminence',
  'reversibility',
]

function scoreColor(value: number): string {
  if (value >= 4) return 'bg-red-500 dark:bg-red-400'
  if (value >= 3) return 'bg-amber-500 dark:bg-amber-400'
  if (value >= 2) return 'bg-yellow-400 dark:bg-yellow-300'
  return 'bg-neutral-300 dark:bg-neutral-600'
}

function totalColor(total: number): string {
  if (total >= 9) return 'text-red-600 dark:text-red-400'
  if (total >= 6) return 'text-amber-600 dark:text-amber-400'
  return 'text-neutral-600 dark:text-neutral-400'
}

interface ScoreMeterProps {
  score: BriefingScore
  compact?: boolean
}

export function ScoreMeter({ score, compact = false }: ScoreMeterProps) {
  return (
    <div className="space-y-2">
      {/* Total */}
      <div className="flex items-baseline gap-2">
        <span
          className={cn('text-xl font-bold tabular-nums', totalColor(score.weightedTotal))}
          aria-label={`Priority score ${score.weightedTotal.toFixed(1)} out of 15`}
        >
          {score.weightedTotal.toFixed(1)}
        </span>
        <span className="text-xs text-neutral-500 dark:text-neutral-500">/ 15 priority</span>
      </div>

      {/* Factor bars */}
      {!compact && (
        <dl className="space-y-1.5" aria-label="Score factor breakdown">
          {FACTOR_ORDER.map((key) => {
            const value = score.factors[key]
            return (
              <div key={key} className="flex items-center gap-2">
                <dt className="w-28 shrink-0 text-xs text-neutral-500 dark:text-neutral-400">
                  {FACTOR_LABELS[key]}
                </dt>
                <div
                  className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
                  role="meter"
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={5}
                  aria-label={`${FACTOR_LABELS[key]}: ${value} out of 5`}
                >
                  <div
                    className={cn('h-full rounded-full transition-all', scoreColor(value))}
                    style={{ width: `${(value / 5) * 100}%` }}
                  />
                </div>
                <dd className="w-4 text-right text-xs font-medium tabular-nums text-neutral-600 dark:text-neutral-400">
                  {value}
                </dd>
              </div>
            )
          })}
        </dl>
      )}

      {/* Rule tags */}
      {score.ruleTags.length > 0 && (
        <div className="flex flex-wrap gap-1" aria-label="Rule-based tags">
          {score.ruleTags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
