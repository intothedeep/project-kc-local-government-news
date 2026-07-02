// Purpose: manual dry-run entrypoint — hits the live Legistar API, maps meetings,
// and logs the count summary. No DB writes. Fails loudly on network errors so
// connectivity issues surface immediately (P1.6 AC: dry-run logs N meetings per
// jurisdiction with source_url set).

import { runIngest } from "./ingest";

let totalPersisted = 0;

const summaries = await runIngest(async (meeting) => {
  // Stub persist: count and log each meeting's source_url for verification.
  totalPersisted++;
  // eslint-disable-next-line no-console
  console.log(`  [meeting] ${meeting.id} | ${meeting.startsAt} | source_url=${meeting.sourceUrl}`);
});

// eslint-disable-next-line no-console
console.log("\n=== Ingest dry-run summary ===");
for (const s of summaries) {
  // eslint-disable-next-line no-console
  console.log(`  ${s.name} (${s.jurisdictionId}): ${s.count} meetings`);
}
// eslint-disable-next-line no-console
console.log(`  TOTAL: ${totalPersisted} meetings mapped`);
