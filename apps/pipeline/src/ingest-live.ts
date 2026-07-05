// Purpose: real DB entrypoint for the Legistar ingest. Seeds the pilot
// jurisdictions idempotently, then persists every mapped meeting via upsert.
// Guarded by DATABASE_URL so it never runs (or connects) without a configured
// Postgres. Not yet executed end-to-end (Phase 1 Option B: live DB deferred until
// Postgres is provisioned — see 00.tasks.md P1.7/P1.8a).

import { env } from "@kc/config";
import {
  closeDb,
  getJurisdictionById,
  insertJurisdiction,
  upsertMeeting,
} from "@kc/db";
import { runIngest } from "./ingest";
import { SEED_JURISDICTIONS } from "./jurisdictions";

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
      "ingest-live requires DATABASE_URL. Provision Postgres, apply the @kc/db " +
        "migration, and set DATABASE_URL in .env.",
    );
  }

  await seedJurisdictions();
  const summaries = await runIngest(async (meeting) => {
    await upsertMeeting(meeting);
  });

  for (const summary of summaries) {
    // eslint-disable-next-line no-console
    console.log(`${summary.name}: ${summary.count} meetings persisted`);
  }

  await closeDb();
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
