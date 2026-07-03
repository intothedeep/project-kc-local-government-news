'use client'
// Purpose: user-tunable priority weights (plan.md hard requirement — "priority
// scoring must be transparent and user-adjustable"). Five sliders, one per
// factor, plus a reset to the published defaults. Pure controlled component:
// owns no state; parent holds the WeightProfile and re-ranks on change.
import type { WeightProfile } from '@kc/types'
import { DEFAULT_WEIGHTS } from '@kc/domain'
import { FACTOR_LABELS, FACTOR_ORDER } from '@/lib/factors'
import { cn } from '@/lib/utils'

const WEIGHT_MIN = 0
const WEIGHT_MAX = 3
const WEIGHT_STEP = 0.25

interface WeightControlsProps {
  weights: WeightProfile
  onChange: (weights: WeightProfile) => void
}

function isDefault(weights: WeightProfile): boolean {
  return FACTOR_ORDER.every((k) => weights[k] === DEFAULT_WEIGHTS[k])
}

export function WeightControls({ weights, onChange }: WeightControlsProps) {
  return (
    <section
      aria-label="Adjust priority weights"
      className={cn(
        'rounded-xl border border-neutral-200 bg-neutral-50 p-4',
        'dark:border-neutral-800 dark:bg-neutral-900/50',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Tune priority weights
        </h2>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_WEIGHTS })}
          disabled={isDefault(weights)}
          className={cn(
            'rounded-md px-2 py-1 text-xs font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
            isDefault(weights)
              ? 'cursor-default text-neutral-400 dark:text-neutral-600'
              : 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40',
          )}
        >
          Reset to defaults
        </button>
      </div>

      <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">
        Higher weight = that factor counts more toward the ranking. Changes re-sort
        the list instantly.
      </p>

      <dl className="grid gap-3 sm:grid-cols-2">
        {FACTOR_ORDER.map((key) => {
          const value = weights[key]
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  {FACTOR_LABELS[key]}
                </dt>
                <dd className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                  ×{value.toFixed(2)}
                </dd>
              </div>
              <input
                type="range"
                min={WEIGHT_MIN}
                max={WEIGHT_MAX}
                step={WEIGHT_STEP}
                value={value}
                onChange={(e) =>
                  onChange({ ...weights, [key]: Number(e.target.value) })
                }
                aria-label={`${FACTOR_LABELS[key]} weight`}
                aria-valuetext={`${value.toFixed(2)} times`}
                className="w-full accent-blue-600 dark:accent-blue-400"
              />
            </div>
          )
        })}
      </dl>
    </section>
  )
}
