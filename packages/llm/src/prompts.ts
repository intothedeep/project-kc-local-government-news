// Purpose: pure prompt builders for Ollama LLM calls.
// These are the anti-hallucination guards (ADR-2, risk #1): they instruct
// the model to summarize ONLY from the supplied document text and to flag
// insufficient content rather than fabricate facts.
// Constraint: no Date.now() or external I/O — deterministic given input.

import type { SummarizeInput } from "@kc/domain";

/**
 * Builds the summary prompt for a meeting document.
 * Instructs the model to cite only the provided text and to admit
 * when text is insufficient, never inventing facts.
 */
export function buildSummaryPrompt(input: SummarizeInput): string {
  const { meeting, documentText } = input;
  return `You are summarizing a public government meeting document.

Meeting: ${meeting.title}
Committee: ${meeting.committee}
Date: ${meeting.startsAt}
Source: ${meeting.sourceUrl}

IMPORTANT RULES:
- Summarize ONLY using the document text below.
- Do NOT invent, infer, or assume facts not explicitly present in the text.
- If the text is insufficient to produce a meaningful summary, state that explicitly.
- Stay concise: approximately 5 sentences.

Document text:
${documentText}

Provide a factual summary of this meeting based solely on the document above.`;
}

/**
 * Builds the tagging prompt for a meeting document.
 * Demands strict JSON output with the five ScoreFactors (0-5 integers)
 * and a list of short rule-like keyword tags.
 */
export function buildTagPrompt(input: SummarizeInput): string {
  const { meeting, documentText } = input;
  return `You are analyzing a public government meeting document for classification.

Meeting: ${meeting.title}
Committee: ${meeting.committee}
Source: ${meeting.sourceUrl}

Document text:
${documentText}

Output STRICT JSON only. No explanation, no markdown fences, no extra text before or after.
The response must match this exact shape:
{
  "tags": ["<short-keyword>"],
  "factors": {
    "impactReach": <integer 0-5>,
    "budgetSize": <integer 0-5>,
    "topicRisk": <integer 0-5>,
    "imminence": <integer 0-5>,
    "reversibility": <integer 0-5>
  }
}

Tags must be short rule-like keywords (e.g. "budget", "zoning", "public-safety").
All factor values must be integers in the range 0-5.`;
}
