// Purpose: a single public meeting parsed from a jurisdiction source.
// Invariant: sourceUrl always points at the origin document (2021 review req).

export interface Meeting {
  id: string;
  jurisdictionId: string;
  committee: string;
  title: string;
  /** Short "why this meeting matters" line; null until parsed/derived. */
  purpose: string | null;
  /** ISO 8601 timestamp of the meeting start. */
  startsAt: string;
  /**
   * When the source published/last-updated this record (UTC ISO 8601) — the
   * news-freshness date used for "latest news" filtering. Distinct from startsAt
   * (the meeting date): an upcoming meeting can have an agenda published today.
   * Null when the source exposes no publish date.
   */
  publishedAt: string | null;
  agendaUrl: string | null;
  minutesUrl: string | null;
  sourceUrl: string;
}
