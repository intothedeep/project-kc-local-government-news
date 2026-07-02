// Purpose: unit tests for extractTextFromBytes (pure fn, no I/O).
// PDF path is validated by the live smoke test, not here.

import { describe, expect, it } from "vitest";
import { extractTextFromBytes } from "./extract-text";
import { DocumentExtractError } from "./errors";

function toBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

describe("extractTextFromBytes — HTML", () => {
  it("strips tags and returns readable text", async () => {
    const html = "<html><body><h1>Budget</h1><p>Vote on $2.5M</p></body></html>";
    const result = await extractTextFromBytes(toBytes(html), "text/html");
    expect(result).toContain("Budget");
    expect(result).toContain("Vote on $2.5M");
    expect(result).not.toMatch(/<[^>]+>/);
  });

  it("strips script and style blocks entirely", async () => {
    const html =
      "<html><head><style>body{color:red}</style></head><body><script>alert('x')</script><p>Hello</p></body></html>";
    const result = await extractTextFromBytes(toBytes(html));
    expect(result).toContain("Hello");
    expect(result).not.toContain("color:red");
    expect(result).not.toContain("alert");
  });

  it("decodes basic HTML entities", async () => {
    const html = "<p>Rock &amp; Roll &lt;3 &gt; than &nbsp; nothing</p>";
    const result = await extractTextFromBytes(toBytes(html), "text/html");
    expect(result).toContain("Rock & Roll");
    expect(result).toContain("<3");
    expect(result).toContain("> than");
  });

  it("collapses whitespace", async () => {
    const html = "<p>Hello   \n\n  World</p>";
    const result = await extractTextFromBytes(toBytes(html), "text/html");
    expect(result).toBe("Hello World");
  });

  it("detects HTML by leading < when no contentType given", async () => {
    const html = "<div>Test</div>";
    const result = await extractTextFromBytes(toBytes(html));
    expect(result).toContain("Test");
    expect(result).not.toContain("<div>");
  });
});

describe("extractTextFromBytes — unsupported", () => {
  it("throws DocumentExtractError for binary non-PDF non-HTML bytes", async () => {
    const bytes = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
    await expect(extractTextFromBytes(bytes)).rejects.toThrow(DocumentExtractError);
    await expect(extractTextFromBytes(bytes)).rejects.toMatchObject({
      reason: "unsupported content type",
    });
  });

  it("throws DocumentExtractError for unknown contentType", async () => {
    const bytes = new Uint8Array([0x00, 0x01]);
    await expect(
      extractTextFromBytes(bytes, "application/octet-stream"),
    ).rejects.toThrow(DocumentExtractError);
  });
});
