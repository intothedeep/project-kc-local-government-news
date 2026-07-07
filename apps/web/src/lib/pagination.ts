// Purpose: pure pagination helpers + briefing partition — no React, no side effects.
// Kept separate from components so logic is independently testable.
import type { BriefingItem } from '@/types/briefing'

export const PAGE_SIZE = 50

/** Ceiling division. 0 items → 0 pages (caller should treat as 1 for display). */
export function pageCount(total: number, size: number): number {
  if (total === 0) return 0
  return Math.ceil(total / size)
}

/** Clamp page to the valid range [1, max(1, count)]. Keeps OOB page requests safe. */
export function clampPage(page: number, count: number): number {
  const max = Math.max(1, count)
  return Math.min(Math.max(1, page), max)
}

/**
 * Slice items for the requested page.
 * Uses clampPage internally so an out-of-range page always returns a valid slice.
 */
export function paginate<T>(items: T[], page: number, size: number): T[] {
  const count = pageCount(items.length, size)
  const safePage = clampPage(page, count)
  const start = (safePage - 1) * size
  return items.slice(start, start + size)
}

/**
 * Partition the ranked briefing pool into:
 * - selected: items where reviewStatus === 'approved' (LEFT pane, no pagination)
 * - all: the full input array (RIGHT pane, superset, paginated)
 *
 * Partition happens AFTER filtering+ranking so both panes share the same ranked order.
 */
export function partitionBriefing(items: BriefingItem[]): {
  selected: BriefingItem[]
  all: BriefingItem[]
} {
  return {
    selected: items.filter((i) => i.reviewStatus === 'approved'),
    all: items,
  }
}
