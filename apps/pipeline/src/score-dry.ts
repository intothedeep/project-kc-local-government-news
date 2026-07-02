// Purpose: live scoring dry-run. Ingests the pilot jurisdictions from the real
// Legistar API, scores every meeting (rule-based, no DB, no LLM), and prints the
// top-N by weighted priority. Demonstrates the ingest -> score path end-to-end.

import { ingestLegistar } from "@kc/ingest";
import { runScoring, type ScoredMeeting } from "./score-run";

const PILOTS = [
  { slug: "kansascity", jurisdictionId: "kcmo" },
  { slug: "olatheks", jurisdictionId: "olatheks" },
];

const TOP_N = 10;

async function main(): Promise<void> {
  // Boundary side effect: current time for imminence (scoring itself is pure).
  const asOf = new Date().toISOString();
  const all: ScoredMeeting[] = [];

  for (const pilot of PILOTS) {
    const meetings = await ingestLegistar(pilot.slug, pilot.jurisdictionId);
    const scored = await runScoring(meetings, asOf, async () => {
      /* dry-run: no persistence */
    });
    all.push(...scored);
    // eslint-disable-next-line no-console
    console.log(`${pilot.jurisdictionId}: scored ${scored.length} meetings`);
  }

  all.sort((a, b) => b.score.weightedTotal - a.score.weightedTotal);

  // eslint-disable-next-line no-console
  console.log(`\nTop ${TOP_N} by weighted priority (asOf ${asOf.slice(0, 10)}):`);
  for (const { meeting, score } of all.slice(0, TOP_N)) {
    // eslint-disable-next-line no-console
    console.log(
      `  ${score.weightedTotal.toFixed(2)}  ${meeting.committee} — ` +
        `${meeting.startsAt.slice(0, 10)}  [${score.ruleTags.join(", ")}]`,
    );
  }
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
