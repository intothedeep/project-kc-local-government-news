// Purpose: orchestrates the Legistar ingest run for the pilot jurisdiction set.
// Dependency-injected persist fn keeps this testable without a live DB.
// The persist fn is expected to be idempotent (upsert-based) so re-runs are safe.

import type { Meeting } from "@kc/types";
import { ingestLegistar } from "@kc/ingest";

interface JurisdictionConfig {
  slug: string;
  jurisdictionId: string;
  name: string;
}

// Pilot set: KCMO + Olathe — both Legistar, one adapter, cross-state.
const PILOT_JURISDICTIONS: JurisdictionConfig[] = [
  { slug: "kansascity", jurisdictionId: "kcmo", name: "Kansas City, MO" },
  { slug: "olatheks", jurisdictionId: "olatheks", name: "Olathe, KS" },
];

export interface IngestSummary {
  jurisdictionId: string;
  name: string;
  count: number;
}

/**
 * Runs the full Legistar ingest for the pilot jurisdictions.
 * Calls persist(m) for each mapped meeting; returns a per-jurisdiction count summary.
 * Idempotency relies on the persist fn performing upserts (see upsertMeeting in @kc/db).
 */
export async function runIngest(
  persist: (m: Meeting) => Promise<void>,
): Promise<IngestSummary[]> {
  const summaries: IngestSummary[] = [];

  for (const jConfig of PILOT_JURISDICTIONS) {
    const meetings = await ingestLegistar(jConfig.slug, jConfig.jurisdictionId);

    for (const meeting of meetings) {
      await persist(meeting);
    }

    summaries.push({
      jurisdictionId: jConfig.jurisdictionId,
      name: jConfig.name,
      count: meetings.length,
    });
  }

  return summaries;
}
