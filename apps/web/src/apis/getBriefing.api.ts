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
  listActiveJurisdictions,
} from '@kc/db'
import type { BriefingRecord } from '@kc/db'
import type { ScoreFactors } from '@kc/types'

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

// Top ~50 meetings by score, with approved summaries where available.
export async function getBriefing(): Promise<BriefingItem[]> {
  const rows = await listBriefingRows(50)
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
