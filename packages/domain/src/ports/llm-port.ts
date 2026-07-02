// Purpose: the LLM boundary (Adapter port). Domain defines the interface;
// infrastructure supplies implementations (Ollama Qwen/Gemma, Claude API, ...)
// selected via env. Keeps summarization/tagging side effects out of the core.

import type { Meeting, ScoreFactors } from "@kc/types";

export interface SummarizeInput {
  meeting: Meeting;
  /** Extracted text of the agenda/minutes document. */
  documentText: string;
}

export interface SummarizeResult {
  text: string;
  /** Echoed source URL — enforces the "summary always cites source" invariant. */
  sourceUrl: string;
}

export interface TagResult {
  tags: string[];
  /** Optional AI-suggested factor scores (secondary to rule-based scoring). */
  factors?: Partial<ScoreFactors>;
}

export interface LlmPort {
  summarize(input: SummarizeInput): Promise<SummarizeResult>;
  tag(input: SummarizeInput): Promise<TagResult>;
}
