// Purpose: anti-hallucination review stage (ADR-2, risk #1) — a second pass that
// verifies each AI summary against its source document and stamps reviewStatus
// (approved | flagged). All I/O is injected (fetch, llm, persist) so this stays
// pure orchestration and testable.
// Fail-safe: a summary whose source document cannot be fetched is flagged, never
// silently approved — government info is high-cost when wrong.

import type { Meeting, Summary } from "@kc/types";
import type { LlmPort, ReviewResult } from "@kc/domain";

export interface ReviewPair {
  meeting: Meeting;
  summary: Summary;
}

export interface ReviewDeps {
  fetchText: (url: string) => Promise<string>;
  llm: LlmPort;
  /** Persist the re-stamped summary (reviewStatus updated). */
  persist: (summary: Summary) => Promise<void>;
  /** Cap document text length to bound prompt size / latency. */
  maxChars?: number;
}

export interface ReviewedSummary {
  /** The input summary with reviewStatus re-stamped from the verdict. */
  summary: Summary;
  /** Full verdict (reason + unsupported claims) for reporting/audit. */
  result: ReviewResult;
}

const DEFAULT_MAX_CHARS = 16_000;

export async function runReview(
  pairs: ReviewPair[],
  deps: ReviewDeps,
): Promise<ReviewedSummary[]> {
  const cap = deps.maxChars ?? DEFAULT_MAX_CHARS;
  const out: ReviewedSummary[] = [];

  for (const { meeting, summary } of pairs) {
    const docUrl = meeting.agendaUrl ?? meeting.minutesUrl;

    let result: ReviewResult;
    if (docUrl === null) {
      // No source document to check against → cannot approve.
      result = {
        status: "flagged",
        reason: "No source document available to verify the summary against.",
        unsupportedClaims: [],
      };
    } else {
      try {
        const fullText = await deps.fetchText(docUrl);
        const documentText =
          fullText.length > cap ? fullText.slice(0, cap) : fullText;
        result = await deps.llm.reviewSummary({
          meeting,
          summaryText: summary.text,
          documentText,
        });
      } catch (error) {
        // Fail-safe: a broken/unreachable source document cannot be verified,
        // so flag rather than throw (never silently approve, never abort batch).
        result = {
          status: "flagged",
          reason: `Source document could not be fetched: ${String(error)}`,
          unsupportedClaims: [],
        };
      }
    }

    const reviewed: Summary = { ...summary, reviewStatus: result.status };
    await deps.persist(reviewed);
    out.push({ summary: reviewed, result });
  }

  return out;
}
