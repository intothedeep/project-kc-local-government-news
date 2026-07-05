// Purpose: raw shape of a single event from the Legistar Web API
// (/v1/{slug}/events). Fields are exactly as returned by the API — no
// transformation. Nullability reflects real API behaviour: future events
// may have null minutesUrl/agendaUrl; EventTime may be null for all-day entries.

export interface LegistarEvent {
  EventId: number;
  /** ISO-like midnight timestamp with no timezone, e.g. "2022-03-10T00:00:00". */
  EventDate: string;
  /** Human-readable time string, e.g. "3:00 PM". Null when absent. */
  EventTime: string | null;
  /** Committee or body name. May have trailing whitespace. */
  EventBodyName: string;
  EventAgendaFile: string | null;
  EventMinutesFile: string | null;
  EventInSiteURL: string;
  EventLocation: string;
  /**
   * Publish / last-modified timestamps (UTC, but the API omits the zone suffix).
   * Optional because older captured fixtures predate their inclusion; the mapper
   * derives a single publishedAt with fallbacks.
   */
  EventAgendaLastPublishedUTC?: string | null;
  EventMinutesLastPublishedUTC?: string | null;
  EventLastModifiedUtc?: string | null;
}
