'use client'
// Purpose: client wrapper for the briefing list — owns jurisdiction filter state.
// Data is fetched server-side and passed as props; only the filter is client state.
// Constraint: "use client" boundary kept narrow so the page shell stays a Server Component.
import { useState } from 'react'
import type { BriefingItem, JurisdictionSummary } from '@/types/briefing'
import { MeetingCard } from '@/components/MeetingCard'
import { cn } from '@/lib/utils'

interface BriefingClientProps {
  items: BriefingItem[]
  jurisdictions: JurisdictionSummary[]
}

export function BriefingClient({ items, jurisdictions }: BriefingClientProps) {
  const [activeId, setActiveId] = useState<string | null>(null)

  const visible = activeId === null
    ? [...items].sort((a, b) => b.score.weightedTotal - a.score.weightedTotal)
    : [...items]
        .filter((i) => i.jurisdictionId === activeId)
        .sort((a, b) => b.score.weightedTotal - a.score.weightedTotal)

  return (
    <div className="space-y-6">
      {/* Jurisdiction filter */}
      <nav aria-label="Filter by jurisdiction">
        <div className="flex flex-wrap gap-2">
          <FilterButton
            active={activeId === null}
            onClick={() => setActiveId(null)}
          >
            All jurisdictions
          </FilterButton>
          {jurisdictions.map((j) => (
            <FilterButton
              key={j.id}
              active={activeId === j.id}
              onClick={() => setActiveId(activeId === j.id ? null : j.id)}
            >
              {j.name}
              <span className="ml-1 rounded-sm bg-current/10 px-1 text-[10px] font-medium">
                {j.state}
              </span>
            </FilterButton>
          ))}
        </div>
      </nav>

      {/* Result count */}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Showing <strong className="text-neutral-900 dark:text-neutral-100">{visible.length}</strong>{' '}
        {visible.length === 1 ? 'item' : 'items'}, sorted by priority score
      </p>

      {/* Cards */}
      <ol className="space-y-4" aria-label="Meeting items sorted by priority">
        {visible.map((item, idx) => (
          <li key={item.meetingId}>
            <div className="flex gap-3">
              <span
                className="mt-5 shrink-0 text-xs font-bold tabular-nums text-neutral-400 dark:text-neutral-600"
                aria-label={`Rank ${idx + 1}`}
              >
                #{idx + 1}
              </span>
              <div className="flex-1">
                <MeetingCard item={item} showJurisdiction={activeId === null} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

interface FilterButtonProps {
  children: React.ReactNode
  active: boolean
  onClick: () => void
}

function FilterButton({ children, active, onClick }: FilterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
        active
          ? 'bg-blue-600 text-white'
          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700',
      )}
      aria-pressed={active}
    >
      {children}
    </button>
  )
}
