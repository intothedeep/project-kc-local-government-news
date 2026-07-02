// Purpose: the ONLY I/O boundary in @kc/ingest.
// Fetches the raw event list from the Legistar public Web API for a given slug.
// All other functions in this package are pure. Errors are typed for caller handling.

import type { LegistarEvent } from "./legistar-event";

const LEGISTAR_BASE = "https://webapi.legistar.com/v1";
const TIMEOUT_MS = 15_000;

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
): Promise<LegistarEvent[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const url = `${LEGISTAR_BASE}/${slug}/events`;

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
