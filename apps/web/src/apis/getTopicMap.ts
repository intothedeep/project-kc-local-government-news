// Purpose: data seam for the topic map page — transforms the raw jurisdiction×tag
// aggregate rows from @kc/db into the grid shape the page renders.
// Server-only: imports from @kc/db (postgres); must never enter a client bundle.
// WHY seam not page: DB→view mapping lives here so the page is pure rendering logic.

import { listTopicMap } from '@kc/db'
import type { TopicMapRecord } from '@kc/db'

const TOPIC_MAP_SINCE_DAYS = 30
// Limit the column count to keep the grid readable on narrow viewports.
const MAX_TOPICS = 10

export interface TopicMapJurisdiction {
  id: string
  name: string
  state: 'MO' | 'KS'
  counts: Record<string, number>
}

export interface TopicMapData {
  /** Top topics by total count across all jurisdictions, desc. Max MAX_TOPICS. */
  topics: string[]
  jurisdictions: TopicMapJurisdiction[]
}

/** Sum counts per tag across all jurisdictions to rank the top topics. */
function rankTopics(rows: TopicMapRecord[], limit: number): string[] {
  const totals = new Map<string, number>()
  for (const r of rows) {
    totals.set(r.tag, (totals.get(r.tag) ?? 0) + r.count)
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag)
}

/** Build jurisdiction rows keyed by id, with count lookup per tag. */
function buildJurisdictions(
  rows: TopicMapRecord[],
  topics: string[],
): TopicMapJurisdiction[] {
  const topicSet = new Set(topics)
  const byId = new Map<string, TopicMapJurisdiction>()

  for (const r of rows) {
    if (!topicSet.has(r.tag)) continue
    let j = byId.get(r.jurisdictionId)
    if (j === undefined) {
      j = {
        id: r.jurisdictionId,
        name: r.jurisdictionName,
        state: r.state,
        counts: {},
      }
      byId.set(r.jurisdictionId, j)
    }
    j.counts[r.tag] = r.count
  }

  // Sort jurisdictions alphabetically for a stable grid.
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export async function getTopicMap(): Promise<TopicMapData> {
  const rows = await listTopicMap(TOPIC_MAP_SINCE_DAYS)
  const topics = rankTopics(rows, MAX_TOPICS)
  const jurisdictions = buildJurisdictions(rows, topics)
  return { topics, jurisdictions }
}
