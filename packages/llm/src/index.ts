// Purpose: public API surface of @kc/llm.
// LlmPort types (LlmPort, SummarizeInput, SummarizeResult, TagResult) live in
// @kc/domain — consumers import them from there, not here.

export { createLlmPort } from "./create-llm-port";
export { createOllamaLlmAdapter } from "./ollama-llm-adapter";
export { buildSummaryPrompt, buildTagPrompt, buildReviewPrompt } from "./prompts";
export { OllamaError, LlmParseError } from "./errors";
