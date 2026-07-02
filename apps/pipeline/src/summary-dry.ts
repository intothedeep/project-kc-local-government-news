// Purpose: live summary dry-run — the full ingest -> extract -> summarize chain.
// Ingests KCMO from the real Legistar API, takes the first few meetings that
// have a document, fetches + summarizes each via the configured LLM (Ollama),
// and prints the source-linked summaries. No DB (stub persist).

import { ingestLegistar, fetchDocumentText } from "@kc/ingest";
import { createLlmPort } from "@kc/llm";
import { env } from "@kc/config";
import { runSummaries } from "./summary-run";

const LIMIT = 2;

async function main(): Promise<void> {
  const meetings = await ingestLegistar("kansascity", "kcmo");
  const withDocs = meetings
    .filter((m) => m.agendaUrl !== null || m.minutesUrl !== null)
    .slice(0, LIMIT);

  // eslint-disable-next-line no-console
  console.log(
    `Summarizing ${withDocs.length} KCMO meetings with ${env.LLM_MODEL}...`,
  );

  const summaries = await runSummaries(withDocs, {
    fetchText: fetchDocumentText,
    llm: createLlmPort(env),
    persist: async () => {
      /* dry-run: no persistence */
    },
    model: `ollama:${env.LLM_MODEL}`,
    createdAt: new Date().toISOString(),
  });

  for (const summary of summaries) {
    // eslint-disable-next-line no-console
    console.log(`\n=== ${summary.meetingId} (${summary.model}) ===`);
    // eslint-disable-next-line no-console
    console.log(`source: ${summary.sourceUrl}`);
    // eslint-disable-next-line no-console
    console.log(summary.text);
  }
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
