// Purpose: unit tests for fetchLegistarEvents (I/O boundary).
// Uses vi.stubGlobal to avoid any real network calls.

import { afterEach, describe, expect, it, vi } from "vitest";
import type { LegistarEvent } from "./legistar-event";
import { fetchLegistarEvents, LegistarFetchError } from "./fetch-legistar-events";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function makeFetchStub(status: number, body: unknown): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as unknown as typeof fetch;
}

describe("fetchLegistarEvents", () => {
  it("resolves with array when fetch returns 200 + array", async () => {
    const events: Partial<LegistarEvent>[] = [
      { EventId: 1, EventBodyName: "Council", EventDate: "2022-01-01T00:00:00", EventTime: "9:00 AM", EventAgendaFile: null, EventMinutesFile: null, EventInSiteURL: "https://example.com", EventLocation: "City Hall" },
    ];
    vi.stubGlobal("fetch", makeFetchStub(200, events));
    const result = await fetchLegistarEvents("testslug");
    expect(result).toHaveLength(1);
    expect(result[0]?.EventId).toBe(1);
  });

  it("throws LegistarFetchError with status 500 when API returns 500", async () => {
    vi.stubGlobal("fetch", makeFetchStub(500, null));
    await expect(fetchLegistarEvents("testslug")).rejects.toThrow(LegistarFetchError);
    await expect(fetchLegistarEvents("testslug")).rejects.toMatchObject({
      slug: "testslug",
      status: 500,
    });
  });

  it("throws LegistarFetchError when response is not an array", async () => {
    vi.stubGlobal("fetch", makeFetchStub(200, { not: "array" }));
    await expect(fetchLegistarEvents("testslug")).rejects.toThrow(LegistarFetchError);
  });

  it("requests no query params when no options are given (back-compat)", async () => {
    const stub = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve([]) });
    vi.stubGlobal("fetch", stub as unknown as typeof fetch);
    await fetchLegistarEvents("kansascity");
    const url = stub.mock.calls[0]?.[0] as string;
    expect(url).toMatch(/\/kansascity\/events$/);
  });

  it("builds a publish-window OData query from sinceIso + top", async () => {
    const stub = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve([]) });
    vi.stubGlobal("fetch", stub as unknown as typeof fetch);
    await fetchLegistarEvents("kansascity", { sinceIso: "2026-01-15", top: 100 });
    const url = stub.mock.calls[0]?.[0] as string;
    // Filter/sort on the publish signal, not the meeting date.
    expect(decodeURIComponent(url)).toContain("EventLastModifiedUtc ge datetime'2026-01-15'");
    expect(decodeURIComponent(url)).toContain("$orderby=EventLastModifiedUtc desc");
    expect(url).toContain("$top=100");
  });
});
