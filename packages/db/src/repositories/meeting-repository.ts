// Purpose: thin data-access functions for the meeting table.
// No domain logic, no transactions — callers own transaction boundaries.
// Explicit snake_case → camelCase mapping so domain types stay DB-agnostic.
// starts_at is stored as TIMESTAMPTZ; the postgres driver returns a JS Date
// which is converted to ISO 8601 string to match the Meeting type invariant.

import type { Meeting } from "@kc/types";
import { getClient } from "../client";

interface MeetingRow {
  id: string;
  jurisdiction_id: string;
  committee: string;
  title: string;
  purpose: string | null;
  starts_at: Date;
  published_at: Date | null;
  agenda_url: string | null;
  minutes_url: string | null;
  source_url: string;
}

function rowToMeeting(row: MeetingRow): Meeting {
  return {
    id: row.id,
    jurisdictionId: row.jurisdiction_id,
    committee: row.committee,
    title: row.title,
    purpose: row.purpose,
    startsAt: row.starts_at.toISOString(),
    publishedAt: row.published_at !== null ? row.published_at.toISOString() : null,
    agendaUrl: row.agenda_url,
    minutesUrl: row.minutes_url,
    sourceUrl: row.source_url,
  };
}

export async function upsertMeeting(m: Meeting): Promise<Meeting> {
  const sql = getClient();
  const rows = await sql<MeetingRow[]>`
    INSERT INTO meeting (
      id, jurisdiction_id, committee, title, purpose,
      starts_at, published_at, agenda_url, minutes_url, source_url
    )
    VALUES (
      ${m.id}, ${m.jurisdictionId}, ${m.committee}, ${m.title}, ${m.purpose},
      ${m.startsAt}, ${m.publishedAt}, ${m.agendaUrl}, ${m.minutesUrl}, ${m.sourceUrl}
    )
    ON CONFLICT (id) DO UPDATE SET
      jurisdiction_id = EXCLUDED.jurisdiction_id,
      committee       = EXCLUDED.committee,
      title           = EXCLUDED.title,
      purpose         = EXCLUDED.purpose,
      starts_at       = EXCLUDED.starts_at,
      published_at    = EXCLUDED.published_at,
      agenda_url      = EXCLUDED.agenda_url,
      minutes_url     = EXCLUDED.minutes_url,
      source_url      = EXCLUDED.source_url
    RETURNING *
  `;
  const row = rows[0];
  if (row === undefined) {
    throw new Error("upsertMeeting: no row returned");
  }
  return rowToMeeting(row);
}

export async function listMeetingsByJurisdiction(
  jurisdictionId: string,
): Promise<Meeting[]> {
  const sql = getClient();
  const rows = await sql<MeetingRow[]>`
    SELECT * FROM meeting
    WHERE jurisdiction_id = ${jurisdictionId}
    ORDER BY starts_at ASC
  `;
  return rows.map(rowToMeeting);
}

// Returns meetings that have a persisted score and at least one document URL,
// ordered by weighted_total DESC. Used by summary-live and review-live to
// bound LLM calls to the highest-priority actionable meetings.
export async function listTopScoredMeetings(limit: number): Promise<Meeting[]> {
  const sql = getClient();
  const rows = await sql<MeetingRow[]>`
    SELECT m.*
    FROM meeting m
    JOIN score s ON s.meeting_id = m.id
    WHERE m.agenda_url IS NOT NULL OR m.minutes_url IS NOT NULL
    ORDER BY s.weighted_total DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToMeeting);
}

// Like listTopScoredMeetings but skips meetings that already have any summary row.
// Idempotent: re-running the summary pipeline skips already-covered meetings.
// Restricted to the recent PUBLISHED window (matches the briefing's news-freshness
// filter) so LLM effort targets meetings the briefing actually surfaces — not
// high-scored decade-old meetings (whose stale document URLs also 404).
export async function listTopScoredMeetingsWithoutSummary(
  limit: number,
): Promise<Meeting[]> {
  const sql = getClient();
  const rows = await sql<MeetingRow[]>`
    SELECT m.*
    FROM meeting m
    JOIN score s ON s.meeting_id = m.id
    WHERE (m.agenda_url IS NOT NULL OR m.minutes_url IS NOT NULL)
      AND m.published_at >= now() - interval '30 days'
      AND NOT EXISTS (
        SELECT 1 FROM summary s2 WHERE s2.meeting_id = m.id
      )
    ORDER BY s.weighted_total DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToMeeting);
}

// Fetches a single meeting by primary key. Used by review-live to resolve
// the meeting associated with each pending summary.
export async function getMeetingById(id: string): Promise<Meeting | null> {
  const sql = getClient();
  const rows = await sql<MeetingRow[]>`
    SELECT * FROM meeting WHERE id = ${id}
  `;
  const row = rows[0];
  return row !== undefined ? rowToMeeting(row) : null;
}
