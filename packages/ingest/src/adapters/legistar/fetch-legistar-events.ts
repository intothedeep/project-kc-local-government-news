// Purpose: the ONLY I/O boundary in @kc/ingest.
// Fetches the raw event list from the Legistar public Web API for a given slug.
// All other functions in this package are pure. Errors are typed for caller handling.

import type { LegistarEvent } from "./legistar-event";

const LEGISTAR_BASE = "https://webapi.legistar.com/v1";
const TIMEOUT_MS = 15_000;

export interface FetchEventsOptions {
  /**
   * ISO date (YYYY-MM-DD). When set, only events PUBLISHED/modified on or after
   * this date are fetched, newest-published first (filter + order on
   * EventLastModifiedUtc). Without it the Legistar API returns its default page
   * — the OLDEST 1000 events (EventId asc), which is never what a news briefing
   * wants. The caller injects a recent window to pull the current news stream:
   * recently-posted agendas (whose meeting may be upcoming) + recently-updated
   * records, regardless of meeting date.
   */
  sinceIso?: string;
  /** Max events to request (Legistar caps at 1000). */
  top?: number;
}

/** Builds the Legistar events query string from the window options. */
function buildEventsQuery(opts: FetchEventsOptions): string {
  const parts: string[] = [];
  if (opts.sinceIso !== undefined) {
    const since = opts.sinceIso.slice(0, 10); // YYYY-MM-DD
    // Filter/sort on the PUBLISH signal (EventLastModifiedUtc), not EventDate, so
    // "latest news" means recently-published — a Dec meeting whose agenda dropped
    // today is today's news. Keep $filter/$orderby literal; encode only the value.
    parts.push(
      `$filter=${encodeURIComponent(`EventLastModifiedUtc ge datetime'${since}'`)}`,
    );
    parts.push(`$orderby=${encodeURIComponent("EventLastModifiedUtc desc")}`);
  }
  if (opts.top !== undefined) {
    parts.push(`$top=${opts.top}`);
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export class LegistarFetchError extends Error {
  constructor(
    public readonly slug: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "LegistarFetchError";
  }
}

/**
 * Fetches all events for the given Legistar slug.
 * Uses global fetch with a 15-second AbortController timeout.
 * Non-2xx responses throw a LegistarFetchError with status + slug.
 * JSON is parsed and validated to be an array; individual field shapes are trusted.
 */
export async function fetchLegistarEvents(
  slug: string,
  opts: FetchEventsOptions = {},
): Promise<LegistarEvent[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const url = `${LEGISTAR_BASE}/${slug}/events${buildEventsQuery(opts)}`;

  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (err) {
    clearTimeout(timer);
    throw new LegistarFetchError(slug, 0, `Network error fetching ${url}: ${String(err)}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new LegistarFetchError(
      slug,
      response.status,
      `Legistar API returned HTTP ${response.status} for slug "${slug}"`,
    );
  }

  const json: unknown = await response.json();

  if (!Array.isArray(json)) {
    throw new LegistarFetchError(
      slug,
      response.status,
      `Legistar API response for slug "${slug}" is not an array`,
    );
  }

  return json as LegistarEvent[];
}
