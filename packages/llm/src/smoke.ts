// Purpose: guarded live-path smoke test for the Ollama adapter.
// Analogous to Phase 1's ingest-live: hits real Ollama at OLLAMA_BASE_URL.
// Run with: pnpm --filter @kc/llm run smoke
// Expected to fail loudly when Ollama is not running (that is intentional while
// the server is deferred). Set OLLAMA_BASE_URL + LLM_MODEL in .env before running.

import { env } from "@kc/config";
import { createLlmPort } from "./create-llm-port";
import type { SummarizeInput } from "@kc/domain";

const sampleInput: SummarizeInput = {
  meeting: {
    id: "smoke-001",
    jurisdictionId: "kcmo",
    committee: "City Council",
    title: "Regular City Council Meeting",
    purpose: null,
    startsAt: "2025-09-15T18:00:00",
    publishedAt: null,
    agendaUrl: "https://kcmo.legistar.com/MeetingDetail.aspx?ID=1",
    minutesUrl: null,
    sourceUrl: "https://kcmo.legistar.com/MeetingDetail.aspx?ID=1",
  },
  documentText:
    "The City Council will consider an ordinance appropriating $2.5 million " +
    "from the general fund for emergency road repairs on I-435. The public " +
    "works committee recommends approval. A second item concerns rezoning of " +
    "a 12-acre parcel at 1234 Main St from residential to mixed-use. The " +
    "planning commission voted 7-2 in favor of the change.",
};

async function main(): Promise<void> {
  console.log(`Smoke: LLM_PROVIDER=${env.LLM_PROVIDER} model=${env.LLM_MODEL}`);
  console.log(`Smoke: OLLAMA_BASE_URL=${env.OLLAMA_BASE_URL}`);

  const port = createLlmPort(env);

  try {
    console.log("Smoke: calling summarize...");
    const result = await port.summarize(sampleInput);
    console.log("\n--- Summary ---");
    console.log(result.text);
    console.log(`\nSource URL: ${result.sourceUrl}`);

    console.log("\nSmoke: calling tag (JSON)...");
    const tagResult = await port.tag(sampleInput);
    console.log("\n--- Tags ---");
    console.log(JSON.stringify(tagResult, null, 2));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\nSmoke FAILED (expected when Ollama is not running):\n  ${msg}`);
    console.error(
      `\nTo fix: start Ollama with 'ollama serve' and pull the model with 'ollama pull ${env.LLM_MODEL}'`,
    );
    process.exit(1);
  }
}

main().catch((err: unknown) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
