// Purpose: jurisdiction (city/council) identity + crawl routing.
// A jurisdiction is either actively covered or a scoping candidate.

export type UsState = "MO" | "KS";
export type JurisdictionStatus = "active" | "candidate";

export interface Jurisdiction {
  id: string;
  name: string;
  state: UsState;
  baseUrl: string;
  /** Key selecting the infrastructure crawl adapter for this site format. */
  adapterKey: string;
  status: JurisdictionStatus;
}
