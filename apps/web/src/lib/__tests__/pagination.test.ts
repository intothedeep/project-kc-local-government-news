import { describe, expect, it } from 'vitest'
import type { BriefingItem } from '@/types/briefing'
import {
  PAGE_SIZE,
  pageCount,
  clampPage,
  paginate,
  partitionBriefing,
} from '@/lib/pagination'

// Minimal BriefingItem fixture — only fields used by partitionBriefing.
function makeItem(
  id: string,
  reviewStatus: BriefingItem['reviewStatus'],
): BriefingItem {
  return {
    meetingId: id,
    jurisdictionId: 'jx',
    jurisdictionName: 'Test JX',
    state: 'MO',
    committee: 'Council',
    title: `Meeting ${id}`,
    purpose: null,
    startsAt: '2026-01-01T18:00:00Z',
    publishedAt: null,
    agendaUrl: null,
    minutesUrl: null,
    sourceUrl: `https://example.com/${id}`,
    summary: null,
    reviewStatus,
    score: {
      factors: {
        impactReach: 0,
        budgetSize: 0,
        topicRisk: 0,
        imminence: 0,
        reversibility: 0,
      },
      weightedTotal: 0,
      ruleTags: [],
    },
  }
}

// ── pageCount ────────────────────────────────────────────────────────────────

describe('pageCount', () => {
  it('returns 0 for 0 items', () => {
    expect(pageCount(0, PAGE_SIZE)).toBe(0)
  })

  it('returns 1 when items fit exactly in one page', () => {
    expect(pageCount(50, 50)).toBe(1)
  })

  it('rounds up when items do not fill the last page', () => {
    expect(pageCount(51, 50)).toBe(2)
    expect(pageCount(1, 50)).toBe(1)
  })

  it('handles exact multiples correctly', () => {
    expect(pageCount(100, 50)).toBe(2)
    expect(pageCount(150, 50)).toBe(3)
  })
})

// ── clampPage ────────────────────────────────────────────────────────────────

describe('clampPage', () => {
  it('returns 1 when page is 0', () => {
    expect(clampPage(0, 3)).toBe(1)
  })

  it('returns 1 when page is negative', () => {
    expect(clampPage(-5, 3)).toBe(1)
  })

  it('returns count when page exceeds count', () => {
    expect(clampPage(10, 3)).toBe(3)
  })

  it('returns the page unchanged when in range', () => {
    expect(clampPage(2, 5)).toBe(2)
  })

  it('treats count=0 as max=1 (prevents dead state)', () => {
    // 0 pages → clamp to 1 so caller always gets a safe starting page.
    expect(clampPage(0, 0)).toBe(1)
    expect(clampPage(1, 0)).toBe(1)
  })
})

// ── paginate ─────────────────────────────────────────────────────────────────

describe('paginate', () => {
  const items = Array.from({ length: 105 }, (_, i) => i)

  it('returns first page slice', () => {
    expect(paginate(items, 1, 50)).toEqual(items.slice(0, 50))
  })

  it('returns last partial page', () => {
    // Page 3 of 3 with 105 items and size 50 → items[100..104]
    expect(paginate(items, 3, 50)).toEqual(items.slice(100, 105))
  })

  it('returns a valid slice for an out-of-range page (clamped to last)', () => {
    // Page 99 far exceeds 3 pages → clamped to page 3
    const result = paginate(items, 99, 50)
    expect(result).toEqual(items.slice(100, 105))
  })

  it('returns empty array for empty input', () => {
    expect(paginate([], 1, 50)).toEqual([])
  })
})

// ── partitionBriefing ────────────────────────────────────────────────────────

describe('partitionBriefing', () => {
  it('selected contains only approved items', () => {
    const items = [
      makeItem('a', 'approved'),
      makeItem('b', 'pending'),
      makeItem('c', 'approved'),
      makeItem('d', 'flagged'),
    ]
    const { selected, all } = partitionBriefing(items)
    expect(selected.map((i) => i.meetingId)).toEqual(['a', 'c'])
    expect(all).toBe(items) // same reference — superset, no copy
  })

  it('selected is empty when no items are approved', () => {
    const items = [makeItem('a', 'pending'), makeItem('b', 'flagged')]
    const { selected, all } = partitionBriefing(items)
    expect(selected).toHaveLength(0)
    expect(all).toHaveLength(2)
  })

  it('selected equals all when every item is approved', () => {
    const items = [makeItem('a', 'approved'), makeItem('b', 'approved')]
    const { selected, all } = partitionBriefing(items)
    expect(selected).toHaveLength(2)
    expect(all).toHaveLength(2)
  })
})
