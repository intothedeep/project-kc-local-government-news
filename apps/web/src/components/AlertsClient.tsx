'use client'
// Purpose: client risk-level filter for the alerts page. The server passes recent
// meetings across all risk levels; this lets the reader see exactly what exists at
// each topic-risk threshold (All / >=1 / >=2 / >=3 / >=4) with live counts, instead
// of a single hardcoded cutoff. Sorted highest-risk first.
import { useMemo, useState } from 'react'
import type { BriefingItem } from '@/types/briefing'
import { MeetingCard } from '@/components/MeetingCard'
import { cn } from '@/lib/utils'

const RISK_LEVELS: { min: number; label: string }[] = [
  { min: 0, label: 'All' },
  { min: 1, label: 'Risk ≥ 1' },
  { min: 2, label: 'Risk ≥ 2' },
  { min: 3, label: 'Risk ≥ 3' },
  { min: 4, label: 'Risk ≥ 4 🚨' },
]

export function AlertsClient({ items }: { items: BriefingItem[] }) {
  // Default to All so the reader sees the full recent set (highest-risk first).
  const [minRisk, setMinRisk] = useState(0)

  const counts = useMemo(
    () => RISK_LEVELS.map((l) => items.filter((i) => i.score.factors.topicRisk >= l.min).length),
    [items],
  )

  const visible = useMemo(
    () =>
      items
        .filter((i) => i.score.factors.topicRisk >= minRisk)
        .sort(
          (a, b) =>
            b.score.factors.topicRisk - a.score.factors.topicRisk ||
            b.score.weightedTotal - a.score.weightedTotal,
        ),
    [items, minRisk],
  )

  return (
    <div className="space-y-6">
      <nav aria-label="Filter by topic-risk level">
        <div className="flex flex-wrap gap-2">
          {RISK_LEVELS.map((level, idx) => (
            <button
              key={level.min}
              type="button"
              onClick={() => setMinRisk(level.min)}
              aria-pressed={minRisk === level.min}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                minRisk === level.min
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700',
              )}
            >
              {level.label}
              <span className="ml-1 rounded-sm bg-current/10 px-1 text-[10px] font-medium tabular-nums">
                {counts[idx]}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-neutral-500 dark:text-neutral-400">
            No meetings at this risk level in the last 30 days.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            <strong className="text-neutral-900 dark:text-neutral-100">{visible.length}</strong>{' '}
            {visible.length === 1 ? 'meeting' : 'meetings'}, highest topic-risk first.
          </p>
          <ol className="space-y-4" aria-label="Meetings by topic-risk level">
            {visible.map((item) => (
              <li key={item.meetingId}>
                <MeetingCard item={item} showJurisdiction />
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
