// Purpose: unit tests for the LlmPort factory (strategy selection).
// Verifies that 'ollama' returns a valid adapter and that unimplemented
// providers throw the documented escalation-path error.

import { describe, expect, it } from "vitest";
import type { Env } from "@kc/config";
import { createLlmPort } from "./create-llm-port";

function makeEnv(provider: Env["LLM_PROVIDER"]): Env {
  return {
    NODE_ENV: "test",
    LLM_PROVIDER: provider,
    LLM_MODEL: "qwen2.5",
    OLLAMA_BASE_URL: "http://localhost:11434",
  } as Env;
}

describe("createLlmPort", () => {
  it("returns an object with summarize and tag for provider 'ollama'", () => {
    const port = createLlmPort(makeEnv("ollama"));
    expect(typeof port.summarize).toBe("function");
    expect(typeof port.tag).toBe("function");
  });

  it("throws not-implemented error for provider 'claude'", () => {
    expect(() => createLlmPort(makeEnv("claude"))).toThrow(
      /not implemented yet.*ADR-2/i,
    );
  });

  it("throws not-implemented error for provider 'vertex'", () => {
    expect(() => createLlmPort(makeEnv("vertex"))).toThrow(
      /not implemented yet.*ADR-2/i,
    );
  });

  it("error message for 'claude' names the provider", () => {
    expect(() => createLlmPort(makeEnv("claude"))).toThrow(/claude/i);
  });

  it("error message for 'vertex' names the provider", () => {
    expect(() => createLlmPort(makeEnv("vertex"))).toThrow(/vertex/i);
  });
});
