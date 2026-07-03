// Purpose: live digest dry-run — ingests KCMO + Olathe from the real Legistar
// API, scores every meeting (rule-based, no DB/LLM), builds DigestItems, and
// "sends" via the console EmailPort adapter so the rendered email is printed
// to stdout. Demonstrates the ingest → score → render → send path end-to-end.
// asOf is read at startup (single boundary side effect); scoring + rendering
// are pure downstream.

import { ingestLegistar } from "@kc/ingest";
import { scoreMeeting } from "@kc/domain";
import { renderBriefingDigest, createEmailPort } from "@kc/email";
import type { DigestItem } from "@kc/email";
import { env } from "@kc/config";

const PILOTS: Array<{ slug: string; jurisdictionId: string; displayName: string }> = [
  { slug: "kansascity", jurisdictionId: "kcmo", displayName: "Kansas City, MO" },
  { slug: "olatheks", jurisdictionId: "olatheks", displayName: "Olathe, KS" },
];

const DIGEST_LIMIT = 8;

async function main(): Promise<void> {
  // Single boundary: capture current time before any pure logic runs.
  const asOf = new Date().toISOString();

  const allItems: DigestItem[] = [];

  for (const pilot of PILOTS) {
    // eslint-disable-next-line no-console
    console.error(`[digest:dry] ingesting ${pilot.displayName} (${pilot.slug})…`);
    const meetings = await ingestLegistar(pilot.slug, pilot.jurisdictionId);

    for (const meeting of meetings) {
      const { weightedTotal } = scoreMeeting(meeting, [], asOf);
      allItems.push({
        jurisdictionName: pilot.displayName,
        committee: meeting.committee,
        title: meeting.title,
        startsAt: meeting.startsAt,
        sourceUrl: meeting.sourceUrl,
        agendaUrl: meeting.agendaUrl,
        summary: null, // LLM summarization not needed for scoring dry-run
        weightedTotal,
      });
    }

    // eslint-disable-next-line no-console
    console.error(`[digest:dry] scored ${meetings.length} meetings for ${pilot.displayName}`);
  }

  const digest = renderBriefingDigest(allItems, {
    limit: DIGEST_LIMIT,
    asOf,
    heading: "KC Local Government Briefing (dry run)",
  });

  const emailPort = createEmailPort(env);
  await emailPort.send({
    to: env.EMAIL_TO,
    from: env.EMAIL_FROM,
    subject: digest.subject,
    text: digest.text,
    html: digest.html,
  });
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
