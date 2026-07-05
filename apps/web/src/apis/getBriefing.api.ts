// Purpose: live DB-backed implementation of the briefing seam.
// Fulfills the exact same contract as getBriefing.mock.api so the UI never
// needs to change when this seam replaces the mock. Called from Server
// Components only — @kc/db (postgres) must never enter a client bundle.
// Invariants enforced here (not in UI):
//   - summary = approved text only; pending/flagged text never reaches the UI.
//   - reviewStatus = 'approved' iff an approved summary is attached, else 'pending'.
//   - sourceUrl always present (meeting.source_url, invariant from DB).

import type { BriefingItem, JurisdictionSummary } from '@/types/briefing'
import {
  listBriefingRows,
  listBriefingRowsByJurisdiction,
  listUrgentBriefingRows,
  listActiveJurisdictions,
} from '@kc/db'
import type { BriefingRecord } from '@kc/db'
import type { ScoreFactors } from '@kc/types'
import { URGENT_TOPIC_RISK_THRESHOLD } from '@kc/domain'

function recordToItem(rec: BriefingRecord): BriefingItem {
  const factors: ScoreFactors = {
    impactReach: rec.impactReach,
    budgetSize: rec.budgetSize,
    topicRisk: rec.topicRisk,
    imminence: rec.imminence,
    reversibility: rec.reversibility,
  }

  // Only attach summary when text is approved. Pending/flagged text is null here.
  const summary = rec.summaryText ?? null
  // Badge: approved when approved text is attached; otherwise reflect the latest
  // summary's real status (flagged vs pending), or 'pending' when none exists.
  const reviewStatus: BriefingItem['reviewStatus'] =
    summary !== null ? 'approved' : (rec.latestStatus ?? 'pending')

  return {
    meetingId: rec.meetingId,
    jurisdictionId: rec.jurisdictionId,
    jurisdictionName: rec.jurisdictionName,
    state: rec.state,
    committee: rec.committee,
    title: rec.title,
    purpose: rec.purpose,
    startsAt: rec.startsAt,
    publishedAt: rec.publishedAt,
    agendaUrl: rec.agendaUrl,
    minutesUrl: rec.minutesUrl,
    sourceUrl: rec.sourceUrl,
    summary,
    reviewStatus,
    score: {
      factors,
      weightedTotal: rec.weightedTotal,
      ruleTags: rec.ruleTags,
    },
  }
}

// Recently-published, top-scored meetings — the "latest news" set. Fetches a
// broad recent window (published within RECENT_WINDOW_DAYS, includes upcoming
// meetings whose agenda dropped recently); the client sub-filters by
// today / 7d / 30d / upcoming. Bumped to 100 so those sub-filters have data.
const RECENT_WINDOW_DAYS = 30
const BRIEFING_LIMIT = 100

export async function getBriefing(): Promise<BriefingItem[]> {
  const rows = await listBriefingRows(BRIEFING_LIMIT, RECENT_WINDOW_DAYS)
  return rows.map(recordToItem)
}

// Recent meetings for a jurisdiction (bounded); the page sorts ascending and
// groups by committee (2021 review req §5).
const JURISDICTION_MEETING_LIMIT = 100

export async function getBriefingByJurisdiction(
  jurisdictionId: string,
): Promise<BriefingItem[]> {
  const rows = await listBriefingRowsByJurisdiction(jurisdictionId, JURISDICTION_MEETING_LIMIT)
  return rows.map(recordToItem)
}

// Active jurisdictions mapped to the summary shape the UI expects.
export async function getJurisdictions(): Promise<JurisdictionSummary[]> {
  const jurisdictions = await listActiveJurisdictions()
  return jurisdictions.map((j) => ({
    id: j.id,
    name: j.name,
    state: j.state,
  }))
}

// High-risk meetings: topicRisk >= URGENT_TOPIC_RISK_THRESHOLD.
// Deliberately limited to 50 — alert-fatigue guard.
const URGENT_LIMIT = 50

export async function getUrgentAlerts(): Promise<BriefingItem[]> {
  const rows = await listUrgentBriefingRows(URGENT_LIMIT, URGENT_TOPIC_RISK_THRESHOLD)
  return rows.map(recordToItem)
}

// Recent meetings across ALL risk levels (minTopicRisk=0), ordered risk-desc, so
// the /alerts page can offer a client-side risk-level filter (All / >=1..>=4).
const ALERTS_FEED_LIMIT = 200

export async function getAlertsFeed(): Promise<BriefingItem[]> {
  const rows = await listUrgentBriefingRows(ALERTS_FEED_LIMIT, 0)
  return rows.map(recordToItem)
}
