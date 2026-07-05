-- Purpose: add published_at (news-freshness date) to meeting for date filtering.
-- Distinct from starts_at (the meeting date): an upcoming meeting can have its
-- agenda published today. Derived at ingest from Legistar's
-- EventAgendaLastPublishedUTC / EventLastModifiedUtc. Nullable — rows ingested
-- before this column, and sources without a publish date, stay NULL.
-- Idempotent: IF NOT EXISTS on both statements.

ALTER TABLE meeting ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Supports the briefing "latest news" filter: recent published rows, newest first.
CREATE INDEX IF NOT EXISTS idx_meeting_published_at
  ON meeting (published_at DESC);
