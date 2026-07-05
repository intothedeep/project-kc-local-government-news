// Purpose: standalone alert delivery entrypoint — queries urgent meetings from
// the live DB, renders a digest with an "URGENT ALERTS" heading, and sends it
// through the EmailPort (console adapter by default when no RESEND_API_KEY).
// Alert-fatigue guard: exits cleanly with a message when there are 0 urgent items.
// WHY separate from run-all: alert delivery is a distinct operational concern;
// run-all is an idempotent pipeline (score → summary → review); alerts are a
// triggered notification. A scheduler invokes both independently.

import { listUrgentBriefingRows, closeDb } from "@kc/db";
import { renderBriefingDigest, createEmailPort } from "@kc/email";
import type { DigestItem } from "@kc/email";
import { URGENT_TOPIC_RISK_THRESHOLD } from "@kc/domain";
import { env } from "@kc/config";

const ALERT_LIMIT = 10;

async function main(): Promise<void> {
  if (!env.DATABASE_URL) {
    // eslint-disable-next-line no-console
    console.error("[alert] DATABASE_URL is not set — aborting.");
    process.exitCode = 1;
    return;
  }

  const asOf = new Date().toISOString();

  // eslint-disable-next-line no-console
  console.error(
    `[alert] querying urgent meetings (topicRisk >= ${URGENT_TOPIC_RISK_THRESHOLD})…`,
  );

  const rows = await listUrgentBriefingRows(ALERT_LIMIT, URGENT_TOPIC_RISK_THRESHOLD);
  await closeDb();

  if (rows.length === 0) {
    // eslint-disable-next-line no-console
    console.log("[alert] No urgent items in the last 30 days — no alert sent. (alert-fatigue guard)");
    return;
  }

  const items: DigestItem[] = rows.map((r) => ({
    jurisdictionName: r.jurisdictionName,
    committee: r.committee,
    title: r.title,
    startsAt: r.startsAt,
    sourceUrl: r.sourceUrl,
    agendaUrl: r.agendaUrl,
    summary: r.summaryText,
    weightedTotal: r.weightedTotal,
  }));

  const digest = renderBriefingDigest(items, {
    limit: ALERT_LIMIT,
    asOf,
    heading: "🚨 URGENT ALERTS — KC Local Government",
  });

  const emailPort = createEmailPort(env);
  await emailPort.send({
    to: env.EMAIL_TO,
    from: env.EMAIL_FROM,
    subject: digest.subject,
    text: digest.text,
    html: digest.html,
  });

  // eslint-disable-next-line no-console
  console.error(`[alert] sent ${rows.length} urgent item(s).`);
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
