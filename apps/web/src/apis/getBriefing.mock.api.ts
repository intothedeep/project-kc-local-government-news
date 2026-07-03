// Purpose: mock data-access layer — fulfills the same contract as the future
// getBriefing.api.ts (DB-backed) so the UI can swap with zero changes.
// Swap point: replace the re-export in getBriefing.ts to point at the DB impl.
import type { BriefingItem, JurisdictionSummary } from '@/types/briefing'
import { MOCK_BRIEFING_ITEMS } from './briefing.mock.data'

export async function getBriefing(): Promise<BriefingItem[]> {
  // Simulate network latency in dev so loading states are testable.
  // Remove for production DB impl.
  return Promise.resolve([...MOCK_BRIEFING_ITEMS])
}

export async function getBriefingByJurisdiction(
  jurisdictionId: string,
): Promise<BriefingItem[]> {
  return Promise.resolve(
    MOCK_BRIEFING_ITEMS.filter((item) => item.jurisdictionId === jurisdictionId),
  )
}

export async function getJurisdictions(): Promise<JurisdictionSummary[]> {
  const seen = new Set<string>()
  const result: JurisdictionSummary[] = []
  for (const item of MOCK_BRIEFING_ITEMS) {
    if (!seen.has(item.jurisdictionId)) {
      seen.add(item.jurisdictionId)
      result.push({
        id: item.jurisdictionId,
        name: item.jurisdictionName,
        state: item.state,
      })
    }
  }
  return Promise.resolve(result)
}
