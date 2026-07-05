// Purpose: public API for @kc/db.
// Exports repository functions (infrastructure boundary) and the closeDb helper.
// All connection side-effects stay in client.ts; this barrel is side-effect-free.

export {
  insertJurisdiction,
  getJurisdictionById,
  listActiveJurisdictions,
} from "./repositories/jurisdiction-repository";

export {
  upsertMeeting,
  listMeetingsByJurisdiction,
  listTopScoredMeetings,
  listTopScoredMeetingsWithoutSummary,
  getMeetingById,
} from "./repositories/meeting-repository";

export {
  insertSummary,
  listSummariesByMeeting,
  updateSummaryReviewStatus,
  listPendingSummaries,
} from "./repositories/summary-repository";

export {
  upsertScore,
  getScoreByMeetingId,
  listTopScores,
} from "./repositories/score-repository";

export {
  listBriefingRows,
  listBriefingRowsByJurisdiction,
  listUrgentBriefingRows,
  listTopicMap,
} from "./repositories/briefing-repository";

export type {
  BriefingRecord,
  TopicMapRecord,
} from "./repositories/briefing-repository";

export { closeDb } from "./client";
