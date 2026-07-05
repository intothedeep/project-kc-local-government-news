// Purpose: data-access barrel — the single import point for all UI code.
// SWAP POINT: flipped from mock to live DB impl (M1, 2026-07-03).
// Mock fallback: apps/web/src/apis/getBriefing.mock.api.ts (untouched).
// No UI file needs to change.
export {
  getBriefing,
  getBriefingByJurisdiction,
  getJurisdictions,
  getUrgentAlerts,
  getAlertsFeed,
} from './getBriefing.api'
