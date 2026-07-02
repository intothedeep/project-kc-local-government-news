// Purpose: strategy factory that selects the LlmPort implementation from env.
// 'ollama' is the only built adapter; 'claude' and 'vertex' are explicit stubs
// for the escalation path described in ADR-2 (faithfulness-critical step).
// Adding a new provider = add a case here + a new adapter module.

import type { LlmPort } from "@kc/domain";
import type { Env } from "@kc/config";
import { createOllamaLlmAdapter } from "./ollama-llm-adapter";

export function createLlmPort(env: Env): LlmPort {
  switch (env.LLM_PROVIDER) {
    case "ollama":
      return createOllamaLlmAdapter({
        baseUrl: env.OLLAMA_BASE_URL,
        model: env.LLM_MODEL,
      });
    case "claude":
      throw new Error(
        "LLM provider 'claude' not implemented yet (escalation path — see ADR-2)",
      );
    case "vertex":
      throw new Error(
        "LLM provider 'vertex' not implemented yet (escalation path — see ADR-2)",
      );
  }
}
