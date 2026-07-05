// Purpose: live DB entrypoint for the scoring stage. Seeds jurisdictions
// idempotently, ingests meetings from Legistar, persists both meetings and
// scores so that summary-live and review-live FK constraints resolve.
// Guarded by DATABASE_URL — will not connect without a configured Postgres.

import { env } from "@kc/config";
import {
  closeDb,
  getJurisdictionById,
  insertJurisdiction,
  upsertMeeting,
  upsertScore,
} from "@kc/db";
import { ingestLegistar } from "@kc/ingest";
import { runScoring } from "./score-run";
import { PILOT_JURISDICTIONS, SEED_JURISDICTIONS } from "./jurisdictions";
import { ingestWindow } from "./ingest-window";

async function seedJurisdictions(): Promise<void> {
  for (const jurisdiction of SEED_JURISDICTIONS) {
    const existing = await getJurisdictionById(jurisdiction.id);
    if (existing === null) {
      await insertJurisdiction(jurisdiction);
    }
  }
}

async function main(): Promise<void> {
  if (env.DATABASE_URL === undefined) {
    throw new Error(
      "score-live requires DATABASE_URL. Provision Postgres, apply the @kc/db " +
        "migration, and set DATABASE_URL in .env.",
    );
  }

  const asOf = new Date().toISOString();
  const window = ingestWindow();
  await seedJurisdictions();

  for (const pilot of PILOT_JURISDICTIONS) {
    const meetings = await ingestLegistar(pilot.slug, pilot.jurisdiction.id, window);

    // Persist meetings before scores so score.meeting_id FK resolves.
    for (const meeting of meetings) {
      await upsertMeeting(meeting);
    }

    // Wrap upsertScore to satisfy the (score) => Promise<void> DI contract;
    // upsertScore returns Promise<Score> which strict TS won't widen to void.
    const scored = await runScoring(meetings, asOf, async (score) => {
      await upsertScore(score);
    });
    // eslint-disable-next-line no-console
    console.log(
      `${pilot.jurisdiction.id}: ${meetings.length} meetings, ${scored.length} scores persisted`,
    );
  }

  await closeDb();
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
