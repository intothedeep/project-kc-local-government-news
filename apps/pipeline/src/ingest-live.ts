// Purpose: real DB entrypoint for the Legistar ingest. Seeds the pilot
// jurisdictions idempotently, then persists every mapped meeting via upsert.
// Guarded by DATABASE_URL so it never runs (or connects) without a configured
// Postgres. Not yet executed end-to-end (Phase 1 Option B: live DB deferred until
// Postgres is provisioned — see 00.tasks.md P1.7/P1.8a).

import type { Jurisdiction } from "@kc/types";
import { env } from "@kc/config";
import {
  closeDb,
  getJurisdictionById,
  insertJurisdiction,
  upsertMeeting,
} from "@kc/db";
import { runIngest } from "./ingest";

// Full jurisdiction records for seeding. ids match the jurisdictionId used by
// the ingest pilot map so meeting FKs resolve. adapter_key=legistar (ADR-6).
const SEED_JURISDICTIONS: Jurisdiction[] = [
  {
    id: "kcmo",
    name: "Kansas City, MO",
    state: "MO",
    baseUrl: "https://kansascity.legistar.com",
    adapterKey: "legistar",
    status: "active",
  },
  {
    id: "olatheks",
    name: "Olathe, KS",
    state: "KS",
    baseUrl: "https://olatheks.legistar.com",
    adapterKey: "legistar",
    status: "active",
  },
];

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
