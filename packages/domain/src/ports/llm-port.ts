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

export interface ReviewInput {
  meeting: Meeting;
  /** The AI summary text to verify. */
  summaryText: string;
  /** Source document text the summary must be grounded in. */
  documentText: string;
}

export interface ReviewResult {
  /**
   * "approved" — every claim is supported by the document.
   * "flagged" — one or more claims are unsupported, OR the check itself
   * could not be completed (fail-safe: doubt → flag, never silently approve).
   */
  status: "approved" | "flagged";
  /** Short human-readable justification for the verdict. */
  reason: string;
  /** Specific summary claims not grounded in the document (empty if approved). */
  unsupportedClaims: string[];
}

export interface LlmPort {
  summarize(input: SummarizeInput): Promise<SummarizeResult>;
  tag(input: SummarizeInput): Promise<TagResult>;
  /**
   * Second-pass anti-hallucination check (ADR-2, risk #1): verifies the summary
   * against its source document. Government info is high-cost when wrong.
   */
  reviewSummary(input: ReviewInput): Promise<ReviewResult>;
}
