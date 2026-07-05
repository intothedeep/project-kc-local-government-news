// Purpose: compute the Legistar ingest publish-window from config. Lives in the
// imperative shell (reads the clock + env) so the @kc/ingest adapter stays a pure
// pass-through of the injected options.

import { env } from "@kc/config";
import type { FetchEventsOptions } from "@kc/ingest";

/** Max events per jurisdiction per fetch (Legistar caps at 1000). */
const FETCH_TOP = 500;

/**
 * Recent publish window: events published/modified in the last INGEST_SINCE_DAYS,
 * newest-published first. This is what keeps the briefing on current news instead
 * of the API's oldest-1000 default.
 */
export function ingestWindow(): FetchEventsOptions {
  const sinceIso = new Date(Date.now() - env.INGEST_SINCE_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return { sinceIso, top: FETCH_TOP };
}
