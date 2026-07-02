-- Purpose: add summary and score tables for Phase 2 (summarize + score pipeline).
-- summary allows multiple rows per meeting (one per model run).
-- score has UNIQUE on meeting_id — one current score per meeting, upserted by the pipeline.
-- Idempotent: all statements use IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS summary (
  id            TEXT        NOT NULL PRIMARY KEY,
  meeting_id    TEXT        NOT NULL REFERENCES meeting (id) ON DELETE CASCADE,
  model         TEXT        NOT NULL,
  text          TEXT        NOT NULL,
  source_url    TEXT        NOT NULL,
  review_status TEXT        NOT NULL
    CHECK (review_status IN ('pending', 'approved', 'flagged'))
    DEFAULT 'pending',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Supports listing summaries for a single meeting ordered by date.
CREATE INDEX IF NOT EXISTS idx_summary_meeting_id
  ON summary (meeting_id);

CREATE TABLE IF NOT EXISTS score (
  id             TEXT    NOT NULL PRIMARY KEY,
  meeting_id     TEXT    NOT NULL UNIQUE REFERENCES meeting (id) ON DELETE CASCADE,
  impact_reach   SMALLINT NOT NULL CHECK (impact_reach   BETWEEN 0 AND 5),
  budget_size    SMALLINT NOT NULL CHECK (budget_size    BETWEEN 0 AND 5),
  topic_risk     SMALLINT NOT NULL CHECK (topic_risk     BETWEEN 0 AND 5),
  imminence      SMALLINT NOT NULL CHECK (imminence      BETWEEN 0 AND 5),
  reversibility  SMALLINT NOT NULL CHECK (reversibility  BETWEEN 0 AND 5),
  weighted_total NUMERIC  NOT NULL,
  rule_tags      TEXT[]   NOT NULL DEFAULT '{}'
);

-- Supports top-N briefing query (ORDER BY weighted_total DESC LIMIT N).
CREATE INDEX IF NOT EXISTS idx_score_weighted_total
  ON score (weighted_total DESC);
