// Purpose: single orchestration entrypoint for the full live pipeline — the one
// command a scheduler/cron invokes. Runs the stages in order and stops on the
// first failure. score-live also ingests + upserts meetings, so a separate
// ingest step would be redundant; the sequence is score → summary → review.
// Every stage is idempotent (upserts + skip-existing), so re-runs are safe and
// only do incremental work.

import { spawnSync } from "node:child_process";

const STAGES = ["score", "summary", "review"] as const;

for (const stage of STAGES) {
  // eslint-disable-next-line no-console
  console.log(`\n=== pipeline: ${stage} ===`);
  const result = spawnSync("pnpm", ["run", stage], { stdio: "inherit" });
  if (result.status !== 0) {
    // eslint-disable-next-line no-console
    console.error(
      `Pipeline stage "${stage}" failed (exit ${result.status ?? "unknown"}). Stopping.`,
    );
    process.exit(result.status ?? 1);
  }
}

// eslint-disable-next-line no-console
console.log("\nPipeline complete: score → summary → review.");
