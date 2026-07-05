// Purpose: pure function mapping a raw LegistarEvent to the domain Meeting type.
// No side effects, no I/O, fully deterministic.
// TZ assumption: EventDate is a wall-clock date in America/Chicago (US Central).
// EventTime is a wall-clock time in the same timezone. We intentionally store
// the combined string as a naive local timestamp (no "Z" / offset suffix) so
// that downstream consumers can apply the correct offset when needed. Adding a
// tz library is explicitly deferred per ADR-1 (simplicity first).

import type { Meeting } from "@kc/types";
import type { LegistarEvent } from "./legistar-event";

/**
 * Parses a Legistar human-readable time string ("3:00 PM") to "HH:MM:SS".
 * Returns "00:00:00" for null or unparseable input.
 */
function parseEventTime(eventTime: string | null): string {
  if (!eventTime) return "00:00:00";
  const match = /^(\d{1,2}):(\d{2})\s+(AM|PM)$/i.exec(eventTime.trim());
  if (!match) return "00:00:00";
  let hours = parseInt(match[1] ?? "0", 10);
  const minutes = match[2] ?? "00";
  const meridiem = (match[3] ?? "AM").toUpperCase();
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${minutes}:00`;
}

/**
 * Extracts the YYYY-MM-DD date part from a Legistar EventDate string.
 * EventDate is always "YYYY-MM-DDT00:00:00" (midnight, no TZ).
 */
function extractDatePart(eventDate: string): string {
  return eventDate.slice(0, 10);
}

/**
 * Normalizes a Legistar *Utc publish timestamp to an unambiguous UTC ISO string.
 * These fields are UTC but omit the zone suffix ("2026-07-02T22:32:33.46"); we
 * append "Z" when no offset is present. Returns null for missing values.
 */
function normalizeUtc(value: string | null | undefined): string | null {
  if (!value) return null;
  return /[Zz]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`;
}

/**
 * Derives the news-freshness "published" date: prefer the agenda publish time,
 * then minutes publish time, then the record's last-modified time.
 */
function derivePublishedAt(raw: LegistarEvent): string | null {
  return normalizeUtc(
    raw.EventAgendaLastPublishedUTC ??
      raw.EventMinutesLastPublishedUTC ??
      raw.EventLastModifiedUtc,
  );
}

/**
 * Maps a raw Legistar API event to a domain Meeting.
 *
 * Constraints:
 * - id is stable across runs: `${jurisdictionId}:${EventId}` enables upsert idempotency.
 * - sourceUrl MUST be non-empty (2021 review invariant); throws if violated.
 * - startsAt is a naive wall-clock ISO string (America/Chicago, no offset suffix).
 */
export function mapLegistarEvent(
  raw: LegistarEvent,
  jurisdictionId: string,
): Meeting {
  if (!raw.EventInSiteURL) {
    throw new Error(
      `mapLegistarEvent: EventInSiteURL is empty for EventId ${raw.EventId} (jurisdictionId=${jurisdictionId}). sourceUrl invariant violated.`,
    );
  }

  const datePart = extractDatePart(raw.EventDate);
  const timePart = parseEventTime(raw.EventTime);
  const committee = raw.EventBodyName.trim();

  return {
    id: `${jurisdictionId}:${raw.EventId}`,
    jurisdictionId,
    committee,
    title: `${committee} — ${datePart}`,
    purpose: null,
    startsAt: `${datePart}T${timePart}`,
    publishedAt: derivePublishedAt(raw),
    agendaUrl: raw.EventAgendaFile ?? null,
    minutesUrl: raw.EventMinutesFile ?? null,
    sourceUrl: raw.EventInSiteURL,
  };
}
