// Purpose: live review dry-run — the full ingest -> extract -> summarize ->
// REVIEW chain against the real Legistar API + Ollama. Proves the second-pass
// anti-hallucination guard both approves faithful summaries AND flags a tampered
// one (a summary with a deliberately invented claim). No DB (stub persist).

import type { Summary } from "@kc/types";
import { ingestLegistar, fetchDocumentText } from "@kc/ingest";
import { createLlmPort } from "@kc/llm";
import { env } from "@kc/config";
import { runSummaries } from "./summary-run";
import { runReview, type ReviewPair } from "./review-run";

const LIMIT = 2;
const INVENTED_CLAIM =
  " The council also unanimously voted to rename City Hall after a local celebrity.";

async function main(): Promise<void> {
  const meetings = await ingestLegistar("kansascity", "kcmo");
  const withDocs = meetings
    .filter((m) => m.agendaUrl !== null || m.minutesUrl !== null)
    .slice(0, LIMIT);

  const llm = createLlmPort(env);
  const createdAt = new Date().toISOString();

  // eslint-disable-next-line no-console
  console.log(
    `Summarizing + reviewing ${withDocs.length} KCMO meetings with ${env.LLM_MODEL}...`,
  );

  const summaries = await runSummaries(withDocs, {
    fetchText: fetchDocumentText,
    llm,
    persist: async () => {},
    model: `ollama:${env.LLM_MODEL}`,
    createdAt,
  });

  const byId = new Map(withDocs.map((m) => [m.id, m]));

  // For each real summary, also build a tampered copy with an invented claim so
  // the review pass has a known-bad case to catch on the same live document.
  const pairs: ReviewPair[] = [];
  for (const summary of summaries) {
    const meeting = byId.get(summary.meetingId);
    if (meeting === undefined) continue;
    pairs.push({ meeting, summary });
    const tampered: Summary = {
      ...summary,
      id: `${summary.id}:tampered`,
      text: summary.text + INVENTED_CLAIM,
    };
    pairs.push({ meeting, summary: tampered });
  }

  const reviewed = await runReview(pairs, {
    fetchText: fetchDocumentText,
    llm,
    persist: async () => {},
  });

  for (const { summary, result } of reviewed) {
    const kind = summary.id.endsWith(":tampered") ? "TAMPERED" : "REAL";
    // eslint-disable-next-line no-console
    console.log(`\n=== ${summary.meetingId} [${kind}] → ${result.status.toUpperCase()} ===`);
    // eslint-disable-next-line no-console
    console.log(`reason: ${result.reason}`);
    if (result.unsupportedClaims.length > 0) {
      // eslint-disable-next-line no-console
      console.log(`unsupported: ${result.unsupportedClaims.join(" | ")}`);
    }
  }
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
