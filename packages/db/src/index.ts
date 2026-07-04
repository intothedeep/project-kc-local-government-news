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
} from "./repositories/meeting-repository";

export {
  insertSummary,
  listSummariesByMeeting,
  updateSummaryReviewStatus,
} from "./repositories/summary-repository";

export {
  upsertScore,
  getScoreByMeetingId,
  listTopScores,
} from "./repositories/score-repository";

export { closeDb } from "./client";
