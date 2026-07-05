// Purpose: fixture-driven unit tests for mapLegistarEvent (pure fn, no I/O).
// Loads both captured Legistar fixtures and validates the full mapping contract.

import { describe, expect, it } from "vitest";
import type { LegistarEvent } from "./legistar-event";
import { mapLegistarEvent } from "./map-legistar-event";
import kcFixture from "./__fixtures__/mock.api.legistar.kansascity.json";
import olatheFixture from "./__fixtures__/mock.api.legistar.olatheks.json";

const STARTS_AT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

const kcEvents = kcFixture as LegistarEvent[];
const olatheEvents = olatheFixture as LegistarEvent[];

const baseEvent: LegistarEvent = {
  EventId: 999,
  EventDate: "2026-12-15T00:00:00",
  EventTime: "3:00 PM",
  EventBodyName: "City Council",
  EventAgendaFile: null,
  EventMinutesFile: null,
  EventInSiteURL: "https://example.com/e/999",
  EventLocation: "City Hall",
};

describe("mapLegistarEvent — publishedAt (news-freshness date)", () => {
  it("prefers agenda publish time and normalizes zone-less UTC with Z", () => {
    const m = mapLegistarEvent(
      { ...baseEvent, EventAgendaLastPublishedUTC: "2026-07-02T22:32:33.46", EventLastModifiedUtc: "2026-07-01T00:00:00" },
      "kcmo",
    );
    expect(m.publishedAt).toBe("2026-07-02T22:32:33.46Z");
  });

  it("falls back to EventLastModifiedUtc when no agenda/minutes publish time", () => {
    const m = mapLegistarEvent({ ...baseEvent, EventLastModifiedUtc: "2026-06-30T10:00:00Z" }, "kcmo");
    expect(m.publishedAt).toBe("2026-06-30T10:00:00Z");
  });

  it("is null when no publish timestamps are present (older fixtures)", () => {
    expect(mapLegistarEvent(baseEvent, "kcmo").publishedAt).toBeNull();
  });
});

describe("mapLegistarEvent — kansascity fixture", () => {
  it("maps every event to a valid Meeting", () => {
    for (const raw of kcEvents) {
      const meeting = mapLegistarEvent(raw, "kcmo");
      expect(meeting.id).toBe(`kcmo:${raw.EventId}`);
      expect(meeting.jurisdictionId).toBe("kcmo");
      expect(meeting.committee).toBe(raw.EventBodyName.trim());
      expect(meeting.sourceUrl).toBeTruthy();
      expect(meeting.startsAt).toMatch(STARTS_AT_RE);
      expect(meeting.purpose).toBeNull();
    }
  });

  it("trims trailing whitespace from committee", () => {
    for (const raw of kcEvents) {
      const meeting = mapLegistarEvent(raw, "kcmo");
      expect(meeting.committee).toBe(meeting.committee.trim());
    }
  });

  it("EventId 1782 (3:00 PM) maps to T15:00:00", () => {
    const raw = kcEvents.find((e) => e.EventId === 1782);
    expect(raw).toBeDefined();
    const meeting = mapLegistarEvent(raw!, "kcmo");
    expect(meeting.startsAt).toBe("2022-03-10T15:00:00");
  });

  it("EventId 1776 (10:30 AM) maps to T10:30:00", () => {
    const raw = kcEvents.find((e) => e.EventId === 1776);
    expect(raw).toBeDefined();
    const meeting = mapLegistarEvent(raw!, "kcmo");
    expect(meeting.startsAt).toBe("2022-03-09T10:30:00");
  });
});

describe("mapLegistarEvent — olatheks fixture", () => {
  it("maps every event to a valid Meeting", () => {
    for (const raw of olatheEvents) {
      const meeting = mapLegistarEvent(raw, "olatheks");
      expect(meeting.id).toBe(`olatheks:${raw.EventId}`);
      expect(meeting.jurisdictionId).toBe("olatheks");
      expect(meeting.committee).toBe(raw.EventBodyName.trim());
      expect(meeting.sourceUrl).toBeTruthy();
      expect(meeting.startsAt).toMatch(STARTS_AT_RE);
      expect(meeting.purpose).toBeNull();
    }
  });

  it("future event (EventId 1707) has minutesUrl === null", () => {
    const raw = olatheEvents.find((e) => e.EventId === 1707);
    expect(raw).toBeDefined();
    const meeting = mapLegistarEvent(raw!, "olatheks");
    expect(meeting.minutesUrl).toBeNull();
  });

  it("EventId 1707 (7:00 PM) maps to T19:00:00", () => {
    const raw = olatheEvents.find((e) => e.EventId === 1707);
    expect(raw).toBeDefined();
    const meeting = mapLegistarEvent(raw!, "olatheks");
    expect(meeting.startsAt).toBe("2026-07-07T19:00:00");
  });

  it("EventId 1750 (3:30 PM) maps to T15:30:00", () => {
    const raw = olatheEvents.find((e) => e.EventId === 1750);
    expect(raw).toBeDefined();
    const meeting = mapLegistarEvent(raw!, "olatheks");
    expect(meeting.startsAt).toBe("2026-05-27T15:30:00");
  });
});

describe("mapLegistarEvent — sourceUrl invariant", () => {
  it("throws when EventInSiteURL is empty string", () => {
    const raw: LegistarEvent = {
      EventId: 999,
      EventDate: "2022-01-01T00:00:00",
      EventTime: "9:00 AM",
      EventBodyName: "Test Body",
      EventAgendaFile: null,
      EventMinutesFile: null,
      EventInSiteURL: "",
      EventLocation: "Somewhere",
    };
    expect(() => mapLegistarEvent(raw, "test")).toThrow(/sourceUrl invariant/);
  });
});
