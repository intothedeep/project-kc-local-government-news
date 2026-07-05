// Purpose: thin read-only repo for the briefing seam.
// Joins meeting + score + jurisdiction + latest approved summary in one query.
// No domain logic; no imports from web types — callers map BriefingRecord to
// their own view models. Follows existing repo conventions (explicit Row
// interface, rowTo* mapper, getClient() call, snake→camelCase).

import { getClient } from "../client";

// DB-side record type — camelCase, all fields from the join.
// weighted_total comes back from postgres.js as string (NUMERIC precision).
export interface BriefingRecord {
  meetingId: string;
  jurisdictionId: string;
  jurisdictionName: string;
  state: "MO" | "KS";
  committee: string;
  title: string;
  purpose: string | null;
  startsAt: string; // ISO 8601
  agendaUrl: string | null;
  minutesUrl: string | null;
  sourceUrl: string;
  impactReach: number;
  budgetSize: number;
  topicRisk: number;
  imminence: number;
  reversibility: number;
  weightedTotal: number;
  ruleTags: string[];
  summaryText: string | null;
  summarySourceUrl: string | null;
}

interface BriefingRow {
  meeting_id: string;
  jurisdiction_id: string;
  jurisdiction_name: string;
  state: string;
  committee: string;
  title: string;
  purpose: string | null;
  starts_at: Date;
  agenda_url: string | null;
  minutes_url: string | null;
  source_url: string;
  impact_reach: number;
  budget_size: number;
  topic_risk: number;
  imminence: number;
  reversibility: number;
  // postgres.js returns NUMERIC as string to preserve precision.
  weighted_total: string;
  rule_tags: string[];
  summary_text: string | null;
  summary_source_url: string | null;
}

function rowToBriefingRecord(row: BriefingRow): BriefingRecord {
  const state = row.state === "MO" || row.state === "KS" ? row.state : (() => {
    throw new Error(`Unknown state value from DB: ${row.state}`);
  })();
  return {
    meetingId: row.meeting_id,
    jurisdictionId: row.jurisdiction_id,
    jurisdictionName: row.jurisdiction_name,
    state,
    committee: row.committee,
    title: row.title,
    purpose: row.purpose,
    startsAt: row.starts_at.toISOString(),
    agendaUrl: row.agenda_url,
    minutesUrl: row.minutes_url,
    sourceUrl: row.source_url,
    impactReach: row.impact_reach,
    budgetSize: row.budget_size,
    topicRisk: row.topic_risk,
    imminence: row.imminence,
    reversibility: row.reversibility,
    weightedTotal: Number(row.weighted_total),
    ruleTags: row.rule_tags,
    summaryText: row.summary_text,
    summarySourceUrl: row.summary_source_url,
  };
}

// Returns top-scored meetings joined with their latest approved summary (or null).
// Meetings with no approved summary still appear — summaryText/summarySourceUrl null.
// Ordered by weighted_total DESC so the briefing shows highest-priority items first.
export async function listBriefingRows(limit: number): Promise<BriefingRecord[]> {
  const sql = getClient();
  const rows = await sql<BriefingRow[]>`
    SELECT
      m.id            AS meeting_id,
      m.jurisdiction_id,
      j.name          AS jurisdiction_name,
      j.state,
      m.committee,
      m.title,
      m.purpose,
      m.starts_at,
      m.agenda_url,
      m.minutes_url,
      m.source_url,
      s.impact_reach,
      s.budget_size,
      s.topic_risk,
      s.imminence,
      s.reversibility,
      s.weighted_total,
      s.rule_tags,
      appr.text       AS summary_text,
      appr.source_url AS summary_source_url
    FROM meeting m
    JOIN score s ON s.meeting_id = m.id
    JOIN jurisdiction j ON j.id = m.jurisdiction_id
    LEFT JOIN LATERAL (
      SELECT s2.text, s2.source_url
      FROM summary s2
      WHERE s2.meeting_id = m.id
        AND s2.review_status = 'approved'
      ORDER BY s2.created_at DESC
      LIMIT 1
    ) appr ON true
    ORDER BY s.weighted_total DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToBriefingRecord);
}

// Returns meetings for a single jurisdiction ordered ascending (2021 review req).
// Same approved-summary lateral join — pending/flagged text never surfaces.
export async function listBriefingRowsByJurisdiction(
  jurisdictionId: string,
): Promise<BriefingRecord[]> {
  const sql = getClient();
  const rows = await sql<BriefingRow[]>`
    SELECT
      m.id            AS meeting_id,
      m.jurisdiction_id,
      j.name          AS jurisdiction_name,
      j.state,
      m.committee,
      m.title,
      m.purpose,
      m.starts_at,
      m.agenda_url,
      m.minutes_url,
      m.source_url,
      s.impact_reach,
      s.budget_size,
      s.topic_risk,
      s.imminence,
      s.reversibility,
      s.weighted_total,
      s.rule_tags,
      appr.text       AS summary_text,
      appr.source_url AS summary_source_url
    FROM meeting m
    JOIN score s ON s.meeting_id = m.id
    JOIN jurisdiction j ON j.id = m.jurisdiction_id
    LEFT JOIN LATERAL (
      SELECT s2.text, s2.source_url
      FROM summary s2
      WHERE s2.meeting_id = m.id
        AND s2.review_status = 'approved'
      ORDER BY s2.created_at DESC
      LIMIT 1
    ) appr ON true
    WHERE m.jurisdiction_id = ${jurisdictionId}
    ORDER BY m.starts_at ASC
  `;
  return rows.map(rowToBriefingRecord);
}
