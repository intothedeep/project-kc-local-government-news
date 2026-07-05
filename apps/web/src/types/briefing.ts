// Purpose: view model for a single briefing item rendered on the web surface.
// Invariants:
//   - sourceUrl is always present (non-negotiable per 2021 review + project mandate).
//   - summary, when present, must link to sourceUrl (enforced at data seam, not here).
//   - score.factors values are in the 0–5 range.
// This type is the contract between the data seam (apis/) and the UI — both sides
// must satisfy it so the mock can be swapped for a DB-backed impl without UI changes.
import type { ScoreFactors } from '@kc/types'

export interface BriefingScore {
  factors: ScoreFactors
  weightedTotal: number
  ruleTags: string[]
}

export interface BriefingItem {
  meetingId: string
  jurisdictionId: string
  jurisdictionName: string
  state: 'MO' | 'KS'
  committee: string
  title: string
  /** Short "why this meeting matters" line; null until enriched. */
  purpose: string | null
  /** ISO 8601 UTC timestamp of the meeting start. */
  startsAt: string
  /** ISO 8601 timestamp the source published/updated the record; null if unknown. */
  publishedAt: string | null
  agendaUrl: string | null
  minutesUrl: string | null
  /** Always present — origin document URL (2021 review req §4). */
  sourceUrl: string
  /** AI-generated summary; null if not yet processed. */
  summary: string | null
  reviewStatus: 'pending' | 'approved' | 'flagged'
  score: BriefingScore
}

export interface JurisdictionSummary {
  id: string
  name: string
  state: 'MO' | 'KS'
}
