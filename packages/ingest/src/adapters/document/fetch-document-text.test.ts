// Purpose: unit tests for fetchDocumentText (I/O boundary).
// Uses vi.stubGlobal to avoid real network calls.
// PDF extraction is validated by the live smoke test, not here.

import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDocumentText } from "./fetch-document-text";
import { DocumentFetchError } from "./errors";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function makeHeaders(contentType: string): Headers {
  return new Headers({ "content-type": contentType });
}

function makeArrayBuffer(str: string): ArrayBuffer {
  return new TextEncoder().encode(str).buffer as ArrayBuffer;
}

function makeFetchStub(
  status: number,
  body: string,
  contentType: string,
): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    headers: makeHeaders(contentType),
    arrayBuffer: () => Promise.resolve(makeArrayBuffer(body)),
  }) as unknown as typeof fetch;
}

describe("fetchDocumentText", () => {
  it("throws DocumentFetchError on 404", async () => {
    vi.stubGlobal("fetch", makeFetchStub(404, "", "text/html"));
    await expect(fetchDocumentText("https://example.com/doc.pdf")).rejects.toThrow(
      DocumentFetchError,
    );
    await expect(fetchDocumentText("https://example.com/doc.pdf")).rejects.toMatchObject({
      url: "https://example.com/doc.pdf",
      status: 404,
    });
  });

  it("throws DocumentFetchError on 500", async () => {
    vi.stubGlobal("fetch", makeFetchStub(500, "", "text/html"));
    await expect(fetchDocumentText("https://example.com/doc.pdf")).rejects.toThrow(
      DocumentFetchError,
    );
    await expect(fetchDocumentText("https://example.com/doc.pdf")).rejects.toMatchObject({
      status: 500,
    });
  });

  it("returns stripped text on 200 with text/html body", async () => {
    const html = "<html><body><h1>Agenda</h1><p>Item 1: Budget $1M</p></body></html>";
    vi.stubGlobal("fetch", makeFetchStub(200, html, "text/html"));
    const result = await fetchDocumentText("https://example.com/agenda.html");
    expect(result).toContain("Agenda");
    expect(result).toContain("Item 1: Budget $1M");
    expect(result).not.toMatch(/<[^>]+>/);
  });

  it("throws DocumentFetchError (status 0) on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );
    await expect(fetchDocumentText("https://example.com/doc.pdf")).rejects.toThrow(
      DocumentFetchError,
    );
    await expect(fetchDocumentText("https://example.com/doc.pdf")).rejects.toMatchObject({
      status: 0,
    });
  });
});
