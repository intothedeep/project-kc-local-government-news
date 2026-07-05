// Purpose: live DB entrypoint for the anti-hallucination review stage. Loads
// ALL pending summaries (not a bounded top-N selection) so the review stage
// stays decoupled from however many summary runs have been performed (M3).
// For each pending summary, resolves the parent meeting via getMeetingById.
// Fail-safe: summaries whose source document is unreachable are flagged, never
// silently approved (ADR-2). Requires summary-live to have run first.
// Guarded by DATABASE_URL — will not connect without a configured Postgres.

import { env } from "@kc/config";
import {
  closeDb,
  listPendingSummaries,
  getMeetingById,
  updateSummaryReviewStatus,
} from "@kc/db";
import { fetchDocumentText } from "@kc/ingest";
import { createLlmPort } from "@kc/llm";
import { runReview, type ReviewPair } from "./review-run";

async function main(): Promise<void> {
  if (env.DATABASE_URL === undefined) {
    throw new Error(
      "review-live requires DATABASE_URL. Run summary-live first to populate " +
        "summary rows.",
    );
  }

  const pendingSummaries = await listPendingSummaries();

  // eslint-disable-next-line no-console
  console.log(`Found ${pendingSummaries.length} pending summaries to review.`);

  if (pendingSummaries.length === 0) {
    // eslint-disable-next-line no-console
    console.log("No pending summaries — review stage done.");
    await closeDb();
    return;
  }

  // Resolve each summary's parent meeting. Flag and skip if meeting row is
  // missing (should never happen in a well-formed DB, but fail-safe).
  const pairs: ReviewPair[] = [];
  for (const summary of pendingSummaries) {
    const meeting = await getMeetingById(summary.meetingId);
    if (meeting === null) {
      // eslint-disable-next-line no-console
      console.warn(
        `review-live: meeting ${summary.meetingId} not found for summary ${summary.id} — flagging.`,
      );
      await updateSummaryReviewStatus(summary.id, "flagged");
      continue;
    }
    pairs.push({ meeting, summary });
  }

  // eslint-disable-next-line no-console
  console.log(`Reviewing ${pairs.length} summaries...`);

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
