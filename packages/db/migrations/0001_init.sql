-- Purpose: baseline schema for jurisdiction and meeting tables.
-- All ids are text (UUID strings) — no ORM, no sequences.
-- Constraint choices mirror the UsState and JurisdictionStatus types in @kc/types.

CREATE TABLE IF NOT EXISTS jurisdiction (
  id          TEXT NOT NULL PRIMARY KEY,
  name        TEXT NOT NULL,
  state       TEXT NOT NULL CHECK (state IN ('MO', 'KS')),
  base_url    TEXT NOT NULL,
  adapter_key TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('active', 'candidate'))
);

CREATE TABLE IF NOT EXISTS meeting (
  id              TEXT        NOT NULL PRIMARY KEY,
  jurisdiction_id TEXT        NOT NULL REFERENCES jurisdiction (id) ON DELETE CASCADE,
  committee       TEXT        NOT NULL,
  title           TEXT        NOT NULL,
  purpose         TEXT,
  starts_at       TIMESTAMPTZ NOT NULL,
  agenda_url      TEXT,
  minutes_url     TEXT,
  source_url      TEXT        NOT NULL
);

-- Supports the most common query: meetings for a jurisdiction ordered by date.
CREATE INDEX IF NOT EXISTS idx_meeting_jurisdiction_starts_at
  ON meeting (jurisdiction_id, starts_at);
