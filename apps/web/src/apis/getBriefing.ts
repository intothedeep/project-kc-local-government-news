// Purpose: data-access barrel — the single import point for all UI code.
// SWAP POINT: when @kc/db is available, replace the import below with
//   export { getBriefing, getBriefingByJurisdiction, getJurisdictions }
//   from './getBriefing.api'
// No UI file needs to change.
export {
  getBriefing,
  getBriefingByJurisdiction,
  getJurisdictions,
} from './getBriefing.mock.api'
