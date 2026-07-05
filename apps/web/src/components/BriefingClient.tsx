'use client'
// Purpose: client wrapper for the briefing list — owns jurisdiction filter +
// date filter + topic tag filter + user-tunable priority weights. Data is
// fetched server-side and passed as props; weights recompute each item's
// weightedTotal client-side (computeWeightedScore is pure) and re-sort live.
// Weights persist to localStorage so a reader's tuning survives reloads.
// "use client" boundary kept narrow (page shell stays a Server Component).
import { useEffect, useMemo, useState } from 'react'
import type { WeightProfile } from '@kc/types'
import { computeWeightedScore, DEFAULT_WEIGHTS } from '@kc/domain'
import type { BriefingItem, JurisdictionSummary } from '@/types/briefing'
import { MeetingCard } from '@/components/MeetingCard'
import { WeightControls } from '@/components/WeightControls'
import { FACTOR_ORDER, maxWeightedTotal } from '@/lib/factors'
import { cn } from '@/lib/utils'

const WEIGHTS_STORAGE_KEY = 'kc.briefing.weights'
const TAG_DISPLAY_LIMIT = 12

// Date filter windows. "recent" = everything fetched (published within the
// server's ~30-day window). today/last7 filter on publishedAt (news-freshness);
// "upcoming" filters on the meeting date (startsAt in the future).
type DateWindow = 'recent' | 'today' | 'last7' | 'upcoming'

const DATE_WINDOWS: { key: DateWindow; label: string }[] = [
  { key: 'recent', label: 'Recent (30 days)' },
  { key: 'today', label: 'Today' },
  { key: 'last7', label: 'Last 7 days' },
  { key: 'upcoming', label: 'Upcoming meetings' },
]

const DAY_MS = 86_400_000

function inDateWindow(item: BriefingItem, window: DateWindow, now: number): boolean {
  if (window === 'recent') return true
  if (window === 'upcoming') return new Date(item.startsAt).getTime() >= now
  // Published-date windows (news-freshness). No publish date → excluded.
  if (item.publishedAt === null) return false
  const pub = new Date(item.publishedAt).getTime()
  if (window === 'today') {
    return new Date(pub).toDateString() === new Date(now).toDateString()
  }
  // last7
  return pub >= now - 7 * DAY_MS && pub <= now
}

/** Validate a parsed value is a full numeric WeightProfile before trusting it. */
function parseWeights(raw: string | null): WeightProfile | null {
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const obj = parsed as Record<string, unknown>
    if (!FACTOR_ORDER.every((k) => typeof obj[k] === 'number')) return null
    return {
      impactReach: obj.impactReach as number,
      budgetSize: obj.budgetSize as number,
      topicRisk: obj.topicRisk as number,
      imminence: obj.imminence as number,
      reversibility: obj.reversibility as number,
    }
  } catch {
    return null
  }
}

/**
 * Compute sorted tag list from all items: de-duped, sorted by frequency desc,
 * capped at limit. Returns only the tag strings (display order).
 */
function buildTopTags(items: BriefingItem[], limit: number): string[] {
  const freq = new Map<string, number>()
  for (const item of items) {
    for (const tag of item.score.ruleTags) {
      freq.set(tag, (freq.get(tag) ?? 0) + 1)
    }
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag]) => tag)
}

interface BriefingClientProps {
  items: BriefingItem[]
  jurisdictions: JurisdictionSummary[]
}

export function BriefingClient({ items, jurisdictions }: BriefingClientProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [dateWindow, setDateWindow] = useState<DateWindow>('recent')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  // Start from published defaults (deterministic SSR); hydrate any saved
  // profile after mount to avoid a hydration mismatch.
  const [weights, setWeights] = useState<WeightProfile>(DEFAULT_WEIGHTS)

  useEffect(() => {
    const saved = parseWeights(localStorage.getItem(WEIGHTS_STORAGE_KEY))
    if (saved !== null) setWeights(saved)
  }, [])

  useEffect(() => {
    localStorage.setItem(WEIGHTS_STORAGE_KEY, JSON.stringify(weights))
  }, [weights])

  const maxTotal = maxWeightedTotal(weights)

  // Top tags computed once from the full unfiltered item set so the tag row
  // is stable and doesn't shift as other filters narrow the list.
  const topTags = useMemo(() => buildTopTags(items, TAG_DISPLAY_LIMIT), [items])

  // Recompute each item's weighted total from its raw factors under the current
  // weights, then rank. computeWeightedScore is the same pure fn the pipeline uses.
  const ranked = useMemo(() => {
    const now = Date.now()
    let scoped =
      activeId === null ? items : items.filter((i) => i.jurisdictionId === activeId)
    if (dateWindow !== 'recent') {
      scoped = scoped.filter((i) => inDateWindow(i, dateWindow, now))
    }
    if (activeTag !== null) {
      scoped = scoped.filter((i) => i.score.ruleTags.includes(activeTag))
    }
    return scoped
      .map((item) => ({
        ...item,
        score: {
          ...item.score,
          weightedTotal: computeWeightedScore(item.score.factors, weights),
        },
      }))
      .sort((a, b) => b.score.weightedTotal - a.score.weightedTotal)
  }, [items, activeId, weights, dateWindow, activeTag])

  const visible = ranked

  return (
    <div className="space-y-6">
      {/* Weight tuning */}
      <WeightControls weights={weights} onChange={setWeights} />

      {/* Date filter (news-freshness) */}
      <nav aria-label="Filter by date">
        <div className="flex flex-wrap gap-2">
          {DATE_WINDOWS.map((w) => (
            <FilterButton
              key={w.key}
              active={dateWindow === w.key}
              onClick={() => setDateWindow(w.key)}
            >
              {w.label}
            </FilterButton>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-neutral-400 dark:text-neutral-500">
          By agenda publish date; "Upcoming" is by meeting date.
        </p>
      </nav>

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

      {/* Topic tag filter — built from union of ruleTags across all items */}
      {topTags.length > 0 && (
        <nav aria-label="Filter by topic">
          <div className="flex flex-wrap gap-2">
            <FilterButton
              active={activeTag === null}
              onClick={() => setActiveTag(null)}
            >
              All topics
            </FilterButton>
            {topTags.map((tag) => (
              <FilterButton
                key={tag}
                active={activeTag === tag}
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              >
                {tag}
              </FilterButton>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-neutral-400 dark:text-neutral-500">
            Scored keywords — select to narrow to meetings matching that topic.
          </p>
        </nav>
      )}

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
                <MeetingCard
                  item={item}
                  showJurisdiction={activeId === null}
                  maxTotal={maxTotal}
                />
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
