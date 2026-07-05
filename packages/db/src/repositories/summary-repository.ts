// Purpose: thin data-access functions for the summary table.
// No domain logic, no transactions — callers own transaction boundaries.
// Explicit snake_case → camelCase mapping so domain types stay DB-agnostic.
// created_at is stored as TIMESTAMPTZ; the postgres driver returns a JS Date
// which is converted to ISO 8601 string to match the Summary type invariant.

import type { Summary, ReviewStatus } from "@kc/types";
import { getClient } from "../client";

interface SummaryRow {
  id: string;
  meeting_id: string;
  model: string;
  text: string;
  source_url: string;
  review_status: string;
  created_at: Date;
}

function rowToSummary(row: SummaryRow): Summary {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    model: row.model,
    text: row.text,
    sourceUrl: row.source_url,
    reviewStatus: row.review_status as ReviewStatus,
    createdAt: row.created_at.toISOString(),
  };
}

export async function insertSummary(s: Summary): Promise<Summary> {
  const sql = getClient();
  const rows = await sql<SummaryRow[]>`
    INSERT INTO summary (id, meeting_id, model, text, source_url, review_status, created_at)
    VALUES (
      ${s.id}, ${s.meetingId}, ${s.model}, ${s.text},
      ${s.sourceUrl}, ${s.reviewStatus}, ${s.createdAt}
    )
    ON CONFLICT (id) DO UPDATE SET
      text          = EXCLUDED.text,
      source_url    = EXCLUDED.source_url,
      review_status = EXCLUDED.review_status
    RETURNING *
  `;
  const row = rows[0];
  if (row === undefined) {
    throw new Error("insertSummary: no row returned");
  }
  return rowToSummary(row);
}

export async function listSummariesByMeeting(
  meetingId: string,
): Promise<Summary[]> {
  const sql = getClient();
  const rows = await sql<SummaryRow[]>`
    SELECT * FROM summary
    WHERE meeting_id = ${meetingId}
    ORDER BY created_at DESC
  `;
  return rows.map(rowToSummary);
}

// Stamps the review verdict onto an existing summary row.
// Used by review-live after runReview resolves approved/flagged status.
export async function updateSummaryReviewStatus(
  id: string,
  reviewStatus: ReviewStatus,
): Promise<void> {
  const sql = getClient();
  await sql`
    UPDATE summary SET review_status = ${reviewStatus} WHERE id = ${id}
  `;
}

// Returns all summaries awaiting review in chronological order.
// Used by review-live (M3) so the review stage is decoupled from the summary
// stage's meeting selection — it reviews whatever is pending, regardless of
// how many summary runs have been performed.
export async function listPendingSummaries(): Promise<Summary[]> {
  const sql = getClient();
  const rows = await sql<SummaryRow[]>`
    SELECT * FROM summary
    WHERE review_status = 'pending'
    ORDER BY created_at ASC
  `;
  return rows.map(rowToSummary);
}
