// Purpose: an AI-generated meeting summary.
// Invariant: every summary carries sourceUrl — no summary without its source
// (anti-hallucination requirement, _docs/background.md risk #1).

export type ReviewStatus = "pending" | "approved" | "flagged";

export interface Summary {
  id: string;
  meetingId: string;
  /** Provider/model id that produced this text, e.g. "ollama:qwen" or "claude". */
  model: string;
  text: string;
  sourceUrl: string;
  reviewStatus: ReviewStatus;
  createdAt: string;
}
