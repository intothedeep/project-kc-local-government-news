// Purpose: pipeline worker entrypoint. Phase 0 is a no-op health check that
// proves cross-package wiring (config + domain + types) resolves and runs.
// Future: ingest -> parse -> summarize (LlmPort) -> score -> persist.

import { env } from "@kc/config";
import { DEFAULT_WEIGHTS } from "@kc/domain";

function run(): void {
  // eslint-disable-next-line no-console
  console.log("[pipeline] boot ok", {
    provider: env.LLM_PROVIDER,
    model: env.LLM_MODEL,
    defaultWeights: DEFAULT_WEIGHTS,
  });
}

run();
