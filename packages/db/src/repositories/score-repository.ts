// Purpose: thin data-access functions for the score table.
// No domain logic, no transactions — callers own transaction boundaries.
// Explicit snake_case → camelCase mapping so domain types stay DB-agnostic.
// The 5 factor columns are lifted into the nested ScoreFactors object.
// weighted_total is stored as NUMERIC; postgres.js returns it as a string
// to preserve precision — coerced to number via Number() at the boundary.

import type { Score, ScoreFactors } from "@kc/types";
import { getClient } from "../client";

interface ScoreRow {
  id: string;
  meeting_id: string;
  impact_reach: number;
  budget_size: number;
  topic_risk: number;
  imminence: number;
  reversibility: number;
  // postgres.js returns NUMERIC as string to avoid floating-point loss.
  weighted_total: string;
  rule_tags: string[];
}

function rowToScore(row: ScoreRow): Score {
  const factors: ScoreFactors = {
    impactReach: row.impact_reach,
    budgetSize: row.budget_size,
    topicRisk: row.topic_risk,
    imminence: row.imminence,
    reversibility: row.reversibility,
  };
  return {
    id: row.id,
    meetingId: row.meeting_id,
    factors,
    weightedTotal: Number(row.weighted_total),
    ruleTags: row.rule_tags,
  };
}

export async function upsertScore(sc: Score): Promise<Score> {
  const sql = getClient();
  const { factors } = sc;
  const rows = await sql<ScoreRow[]>`
    INSERT INTO score (
      id, meeting_id,
      impact_reach, budget_size, topic_risk, imminence, reversibility,
      weighted_total, rule_tags
    )
    VALUES (
      ${sc.id}, ${sc.meetingId},
      ${factors.impactReach}, ${factors.budgetSize}, ${factors.topicRisk},
      ${factors.imminence}, ${factors.reversibility},
      ${sc.weightedTotal}, ${sc.ruleTags}
    )
    ON CONFLICT (meeting_id) DO UPDATE SET
      id             = EXCLUDED.id,
      impact_reach   = EXCLUDED.impact_reach,
      budget_size    = EXCLUDED.budget_size,
      topic_risk     = EXCLUDED.topic_risk,
      imminence      = EXCLUDED.imminence,
      reversibility  = EXCLUDED.reversibility,
      weighted_total = EXCLUDED.weighted_total,
      rule_tags      = EXCLUDED.rule_tags
    RETURNING *
  `;
  const row = rows[0];
  if (row === undefined) {
    throw new Error("upsertScore: no row returned");
  }
  return rowToScore(row);
}

export async function getScoreByMeetingId(
  meetingId: string,
): Promise<Score | null> {
  const sql = getClient();
  const rows = await sql<ScoreRow[]>`
    SELECT * FROM score WHERE meeting_id = ${meetingId}
  `;
  const row = rows[0];
  return row !== undefined ? rowToScore(row) : null;
}

export async function listTopScores(limit: number): Promise<Score[]> {
  const sql = getClient();
  const rows = await sql<ScoreRow[]>`
    SELECT * FROM score
    ORDER BY weighted_total DESC
    LIMIT ${limit}
  `;
  return rows.map(rowToScore);
}
