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
  startsAt: string; // ISO 8601 (meeting date)
  publishedAt: string | null; // ISO 8601 (news-freshness date), null if unknown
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
  // review_status of the latest summary (any status), so callers can show a
  // flagged vs pending badge even when the flagged/pending TEXT is withheld.
  // null when the meeting has no summary yet.
  latestStatus: "pending" | "approved" | "flagged" | null;
}

// DB-side record for the topic map aggregate query.
export interface TopicMapRecord {
  jurisdictionId: string;
  jurisdictionName: string;
  state: "MO" | "KS";
  tag: string;
  count: number;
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
  published_at: Date | null;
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
  latest_status: string | null;
}

interface TopicMapRow {
  jurisdiction_id: string;
  jurisdiction_name: string;
  state: string;
  tag: string;
  count: string; // postgres returns bigint counts as string
}

function narrowStatus(value: string): "pending" | "approved" | "flagged" {
  if (value === "pending" || value === "approved" || value === "flagged") {
    return value;
  }
  throw new Error(`Unknown review_status from DB: ${value}`);
}

function narrowState(value: string): "MO" | "KS" {
  if (value === "MO" || value === "KS") return value;
  throw new Error(`Unknown state value from DB: ${value}`);
}

function rowToBriefingRecord(row: BriefingRow): BriefingRecord {
  return {
    meetingId: row.meeting_id,
    jurisdictionId: row.jurisdiction_id,
    jurisdictionName: row.jurisdiction_name,
    state: narrowState(row.state),
    committee: row.committee,
    title: row.title,
    purpose: row.purpose,
    startsAt: row.starts_at.toISOString(),
    publishedAt: row.published_at !== null ? row.published_at.toISOString() : null,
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
    latestStatus: row.latest_status === null ? null : narrowStatus(row.latest_status),
  };
}

// ---------------------------------------------------------------------------
// Shared CTE fragment — the two LATERAL joins for approved summary + latest
// status are identical across all three queries; extracted for DRY reference.
// ---------------------------------------------------------------------------

// Returns recently-published, top-scored meetings joined with their latest
// approved summary (or null). Filtered to meetings PUBLISHED within `sinceDays`
// (news-freshness) so the briefing shows current news, not decade-old meetings;
// rows with NULL published_at (pre-migration) are excluded. Meetings with no
// approved summary still appear (summaryText null). Ordered by weighted_total DESC.
export async function listBriefingRows(
  limit: number,
  sinceDays: number,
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
      m.published_at,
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
      appr.source_url AS summary_source_url,
      latest.review_status AS latest_status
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
    LEFT JOIN LATERAL (
      SELECT s3.review_status
      FROM summary s3
      WHERE s3.meeting_id = m.id
      ORDER BY s3.created_at DESC
      LIMIT 1
    ) latest ON true
    WHERE m.published_at >= now() - (${sinceDays} * interval '1 day')
    ORDER BY s.weighted_total DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToBriefingRecord);
}

// Returns recently-published meetings whose topic_risk score is at or above
// minTopicRisk. Same approved-summary LATERAL joins; same news-freshness window.
// Ordered by topic_risk DESC then weighted_total DESC so the highest-risk items
// appear first regardless of the composite score.
export async function listUrgentBriefingRows(
  limit: number,
  minTopicRisk: number,
): Promise<BriefingRecord[]> {
  const sql = getClient();
  // WHY 30-day window: same freshness constraint as the main briefing so we
  // don't surface decade-old emergency meetings as "urgent". Caller can override
  // limit to cap alert volume (alert-fatigue guard per ADR).
  const URGENT_WINDOW_DAYS = 30;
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
      m.published_at,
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
      appr.source_url AS summary_source_url,
      latest.review_status AS latest_status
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
    LEFT JOIN LATERAL (
      SELECT s3.review_status
      FROM summary s3
      WHERE s3.meeting_id = m.id
      ORDER BY s3.created_at DESC
      LIMIT 1
    ) latest ON true
    WHERE m.published_at >= now() - (${URGENT_WINDOW_DAYS} * interval '1 day')
      AND s.topic_risk >= ${minTopicRisk}
    ORDER BY s.topic_risk DESC, s.weighted_total DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToBriefingRecord);
}

// Returns the most recent `limit` meetings for a jurisdiction (bounded so a
// jurisdiction with ~1000 meetings does not render 1000 cards). Callers sort
// ascending for display (2021 review req §5). Same approved-summary lateral
// join — pending/flagged text never surfaces; latest_status drives the badge.
export async function listBriefingRowsByJurisdiction(
  jurisdictionId: string,
  limit: number,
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
      m.published_at,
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
      appr.source_url AS summary_source_url,
      latest.review_status AS latest_status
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
    LEFT JOIN LATERAL (
      SELECT s3.review_status
      FROM summary s3
      WHERE s3.meeting_id = m.id
      ORDER BY s3.created_at DESC
      LIMIT 1
    ) latest ON true
    WHERE m.jurisdiction_id = ${jurisdictionId}
    ORDER BY m.starts_at DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToBriefingRecord);
}

// Aggregates rule_tags per jurisdiction over recently-published meetings.
// Uses LATERAL unnest to expand the tags array into individual rows so we can
// GROUP BY tag. Returns one row per (jurisdiction, tag) pair with a count.
export async function listTopicMap(sinceDays: number): Promise<TopicMapRecord[]> {
  const sql = getClient();
  const rows = await sql<TopicMapRow[]>`
    SELECT
      j.id   AS jurisdiction_id,
      j.name AS jurisdiction_name,
      j.state,
      tag,
      count(*)::text AS count
    FROM meeting m
    JOIN jurisdiction j ON j.id = m.jurisdiction_id
    JOIN score s ON s.meeting_id = m.id
    CROSS JOIN LATERAL unnest(s.rule_tags) AS tag
    WHERE m.published_at >= now() - (${sinceDays} * interval '1 day')
    GROUP BY j.id, j.name, j.state, tag
    ORDER BY j.name ASC, count DESC
  `;
  return rows.map((r) => ({
    jurisdictionId: r.jurisdiction_id,
    jurisdictionName: r.jurisdiction_name,
    state: narrowState(r.state),
    tag: r.tag,
    count: Number(r.count),
  }));
}
