// Purpose: live DB entrypoint for the summary stage. Pulls the top-scored
// meetings that carry a document URL AND have no existing summary row, so
// re-running is idempotent (M3 skip-existing gate). Bounded to SUMMARY_LIMIT
// so LLM wall-clock stays manageable (gemma4:12b local, ~10-30 s/call).
// Requires score-live to have run first (meeting + score rows).
// Guarded by DATABASE_URL — will not connect without a configured Postgres.

import { env } from "@kc/config";
import {
  closeDb,
  insertSummary,
  listTopScoredMeetingsWithoutSummary,
} from "@kc/db";
import { fetchDocumentText } from "@kc/ingest";
import { createLlmPort } from "@kc/llm";
import { runSummaries } from "./summary-run";

async function main(): Promise<void> {
  if (env.DATABASE_URL === undefined) {
    throw new Error(
      "summary-live requires DATABASE_URL. Run score-live first to populate " +
        "meeting + score rows.",
    );
  }

  const limit = env.SUMMARY_LIMIT;
  const meetings = await listTopScoredMeetingsWithoutSummary(limit);

  // eslint-disable-next-line no-console
  console.log(
    `SUMMARY_LIMIT=${limit}. Selected ${meetings.length} meetings without existing summary ` +
      `(skipped already-covered meetings). Model: ${env.LLM_MODEL}`,
  );

  if (meetings.length === 0) {
    // eslint-disable-next-line no-console
    console.log("No new meetings to summarize — all covered or none eligible.");
    await closeDb();
    return;
  }

  const summaries = await runSummaries(meetings, {
    fetchText: fetchDocumentText,
    llm: createLlmPort(env),
    // Wrap insertSummary to satisfy (summary) => Promise<void>; insertSummary
    // returns Promise<Summary> which strict TS won't widen to void.
    persist: async (summary) => {
      await insertSummary(summary);
    },
    model: `ollama:${env.LLM_MODEL}`,
    createdAt: new Date().toISOString(),
  });

  // eslint-disable-next-line no-console
  console.log(`${summaries.length} summaries persisted`);

  await closeDb();
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
