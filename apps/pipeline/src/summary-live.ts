// Purpose: live DB entrypoint for the summary stage. Pulls the top-scored
// meetings that carry a document URL, summarizes each via the local Ollama LLM,
// and persists every summary. Bounded to LIMIT meetings so LLM wall-clock time
// stays manageable. Requires score-live to have run first (meeting + score rows).
// Guarded by DATABASE_URL — will not connect without a configured Postgres.

import { env } from "@kc/config";
import { closeDb, insertSummary, listTopScoredMeetings } from "@kc/db";
import { fetchDocumentText } from "@kc/ingest";
import { createLlmPort } from "@kc/llm";
import { runSummaries } from "./summary-run";

// Keep bounded — each meeting triggers one LLM call (Ollama, local, ~10-30 s each).
const LIMIT = 8;

async function main(): Promise<void> {
  if (env.DATABASE_URL === undefined) {
    throw new Error(
      "summary-live requires DATABASE_URL. Run score-live first to populate " +
        "meeting + score rows.",
    );
  }

  const meetings = await listTopScoredMeetings(LIMIT);
  // eslint-disable-next-line no-console
  console.log(
    `Summarizing top ${meetings.length} scored meetings with ${env.LLM_MODEL}...`,
  );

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
