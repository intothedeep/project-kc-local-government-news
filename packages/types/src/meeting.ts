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
  agendaUrl: string | null;
  minutesUrl: string | null;
  sourceUrl: string;
}
