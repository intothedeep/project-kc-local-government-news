// Purpose: summary pipeline stage — fetch a meeting's agenda/minutes document
// text, summarize it via the LlmPort, and persist. All I/O is injected (fetch,
// llm, persist, clock) so this stays pure orchestration and testable.
// Source invariant: meetings with no document URL are skipped — no summary
// without a source document.

import type { Meeting, Summary } from "@kc/types";
import type { LlmPort } from "@kc/domain";

export interface SummaryDeps {
  fetchText: (url: string) => Promise<string>;
  llm: LlmPort;
  persist: (summary: Summary) => Promise<void>;
  /** Provenance label stored on Summary.model, e.g. "ollama:gemma4:12b". */
  model: string;
  /** Injected ISO timestamp (no hidden clock access here). */
  createdAt: string;
  /** Cap document text length to bound prompt size / latency. */
  maxChars?: number;
}

const DEFAULT_MAX_CHARS = 16_000;

export async function runSummaries(
  meetings: Meeting[],
  deps: SummaryDeps,
): Promise<Summary[]> {
  const cap = deps.maxChars ?? DEFAULT_MAX_CHARS;
  const out: Summary[] = [];

  for (const meeting of meetings) {
    const docUrl = meeting.agendaUrl ?? meeting.minutesUrl;
    if (docUrl === null) continue; // no source document → no summary

    // Per-meeting boundary: a single stale/broken document URL (e.g. a dead
    // legistar host, a 404, a fetch timeout) must NOT abort the whole batch.
    // Skip the offending meeting and continue; it stays uncovered for a retry.
    try {
      const fullText = await deps.fetchText(docUrl);
      const documentText =
        fullText.length > cap ? fullText.slice(0, cap) : fullText;

      const result = await deps.llm.summarize({ meeting, documentText });

      const summary: Summary = {
        id: `summary:${meeting.id}:${deps.model}`,
        meetingId: meeting.id,
        model: deps.model,
        text: result.text,
        sourceUrl: result.sourceUrl,
        reviewStatus: "pending",
        createdAt: deps.createdAt,
      };
      await deps.persist(summary);
      out.push(summary);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn(
        `runSummaries: skipping ${meeting.id} — ${String(error)}`,
      );
    }
  }

  return out;
}
