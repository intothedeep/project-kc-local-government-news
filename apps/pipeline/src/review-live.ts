// Purpose: live DB entrypoint for the anti-hallucination review stage. Loads
// the same top-scored meeting set used by summary-live, fetches their persisted
// summaries, runs a second-pass LLM review, and stamps reviewStatus on each row.
// Fail-safe: summaries whose source document is unreachable are flagged, never
// silently approved (ADR-2). Requires summary-live to have run first.
// Guarded by DATABASE_URL — will not connect without a configured Postgres.

import { env } from "@kc/config";
import {
  closeDb,
  listTopScoredMeetings,
  listSummariesByMeeting,
  updateSummaryReviewStatus,
} from "@kc/db";
import { fetchDocumentText } from "@kc/ingest";
import { createLlmPort } from "@kc/llm";
import { runReview, type ReviewPair } from "./review-run";

// Mirror the boundary from summary-live — review the same set of meetings.
const LIMIT = 8;

async function main(): Promise<void> {
  if (env.DATABASE_URL === undefined) {
    throw new Error(
      "review-live requires DATABASE_URL. Run summary-live first to populate " +
        "summary rows.",
    );
  }

  const meetings = await listTopScoredMeetings(LIMIT);

  const pairs: ReviewPair[] = [];
  for (const meeting of meetings) {
    const summaries = await listSummariesByMeeting(meeting.id);
    for (const summary of summaries) {
      pairs.push({ meeting, summary });
    }
  }

  // eslint-disable-next-line no-console
  console.log(`Reviewing ${pairs.length} summaries across ${meetings.length} meetings...`);

  const reviewed = await runReview(pairs, {
    fetchText: fetchDocumentText,
    llm: createLlmPort(env),
    // Only the status column changes — use targeted UPDATE, not full re-insert.
    persist: async (summary) => {
      await updateSummaryReviewStatus(summary.id, summary.reviewStatus);
    },
  });

  // Report the status breakdown so the caller can see approved vs. flagged.
  const breakdown: Record<string, number> = {};
  for (const { summary } of reviewed) {
    breakdown[summary.reviewStatus] =
      (breakdown[summary.reviewStatus] ?? 0) + 1;
  }
  // eslint-disable-next-line no-console
  console.log(
    `Review complete — ${reviewed.length} total:`,
    Object.entries(breakdown)
      .map(([k, v]) => `${v} ${k}`)
      .join(", "),
  );

  await closeDb();
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
