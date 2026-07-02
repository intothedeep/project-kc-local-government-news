// Purpose: scoring pipeline stage — turns ingested meetings into persisted
// priority Scores. Pure scoring (@kc/domain) + DI persist keeps this testable
// and runnable without a live DB. asOf is injected (no hidden clock access here).

import type { Meeting, Score } from "@kc/types";
import { scoreMeeting } from "@kc/domain";

export interface ScoredMeeting {
  meeting: Meeting;
  score: Score;
}

/**
 * Scores each meeting (rule-based, tags optional) and persists via the injected
 * fn. Returns the scored pairs so callers can rank/report. Idempotent when the
 * persist fn upserts on meeting_id (see upsertScore in @kc/db).
 */
export async function runScoring(
  meetings: Meeting[],
  asOf: string,
  persistScore: (score: Score) => Promise<void>,
): Promise<ScoredMeeting[]> {
  const scored: ScoredMeeting[] = [];

  for (const meeting of meetings) {
    const { factors, ruleTags, weightedTotal } = scoreMeeting(meeting, [], asOf);
    const score: Score = {
      id: `score:${meeting.id}`,
      meetingId: meeting.id,
      factors,
      weightedTotal,
      ruleTags,
    };
    await persistScore(score);
    scored.push({ meeting, score });
  }

  return scored;
}
