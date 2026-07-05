// Purpose: composes fetchLegistarEvents (I/O) and mapLegistarEvent (pure) into
// the single public adapter function for the Legistar platform.
// This is the only export surface for consuming code; no DB access here.

import type { Meeting } from "@kc/types";
import {
  fetchLegistarEvents,
  type FetchEventsOptions,
} from "./fetch-legistar-events";
import { mapLegistarEvent } from "./map-legistar-event";

/**
 * Fetches and maps Legistar events for the given slug + jurisdictionId.
 * `opts` bounds the fetch to a recent publish window (see FetchEventsOptions);
 * without it the API returns the oldest events, which is not what a briefing wants.
 * Returns a Meeting[] ready for persistence by the caller.
 * No side effects beyond the single HTTP fetch.
 */
export async function ingestLegistar(
  slug: string,
  jurisdictionId: string,
  opts: FetchEventsOptions = {},
): Promise<Meeting[]> {
  const raw = await fetchLegistarEvents(slug, opts);
  return raw.map((event) => mapLegistarEvent(event, jurisdictionId));
}
