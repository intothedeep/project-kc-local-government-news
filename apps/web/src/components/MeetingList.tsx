// Purpose: render a ranked list of meeting cards with count heading.
// Server Component — no hooks, no "use client". Rank = position within THIS list.
import type { BriefingItem } from '@/types/briefing'
import { MeetingCard } from '@/components/MeetingCard'

interface MeetingListProps {
  items: BriefingItem[]
  showJurisdiction: boolean
  maxTotal: number
  ariaLabel: string
  emptyLabel?: string
}

export function MeetingList({
  items,
  showJurisdiction,
  maxTotal,
  ariaLabel,
  emptyLabel = 'No items match the current filters.',
}: MeetingListProps) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-neutral-500 dark:text-neutral-400">{emptyLabel}</p>
    )
  }

  return (
    <>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <strong className="text-neutral-900 dark:text-neutral-100">{items.length}</strong>{' '}
        {items.length === 1 ? 'item' : 'items'}
      </p>
      <ol className="mt-3 space-y-4" aria-label={ariaLabel}>
        {items.map((item, idx) => (
          <li key={item.meetingId}>
            <div className="flex gap-3">
              <span
                className="mt-5 shrink-0 text-xs font-bold tabular-nums text-neutral-400 dark:text-neutral-600"
                aria-label={`Rank ${idx + 1}`}
              >
                #{idx + 1}
              </span>
              <div className="flex-1">
                <MeetingCard
                  item={item}
                  showJurisdiction={showJurisdiction}
                  maxTotal={maxTotal}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
