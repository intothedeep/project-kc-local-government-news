// Purpose: orchestrates the Legistar ingest run for the pilot jurisdiction set.
// Dependency-injected persist fn keeps this testable without a live DB.
// The persist fn is expected to be idempotent (upsert-based) so re-runs are safe.

import type { Meeting } from "@kc/types";
import { ingestLegistar } from "@kc/ingest";
import { PILOT_JURISDICTIONS } from "./jurisdictions";
import { ingestWindow } from "./ingest-window";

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
  const window = ingestWindow();

  for (const pilot of PILOT_JURISDICTIONS) {
    const meetings = await ingestLegistar(pilot.slug, pilot.jurisdiction.id, window);

    for (const meeting of meetings) {
      await persist(meeting);
    }

    summaries.push({
      jurisdictionId: pilot.jurisdiction.id,
      name: pilot.jurisdiction.name,
      count: meetings.length,
    });
  }

  return summaries;
}
