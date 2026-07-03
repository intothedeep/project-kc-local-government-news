// Purpose: tests for the pure digest renderer.
// Verifies: item cap, sort order, source-link invariant, HTML safety, subject format.

import { describe, it, expect } from "vitest";
import { renderBriefingDigest } from "./render-digest";
import type { DigestItem } from "./render-digest";

function makeItem(
  weightedTotal: number,
  overrides: Partial<DigestItem> = {},
): DigestItem {
  return {
    jurisdictionName: "KCMO",
    committee: "City Council",
    title: `Meeting #${weightedTotal}`,
    startsAt: "2026-07-10T19:00:00Z",
    sourceUrl: `https://legistar.com/meeting/${weightedTotal}`,
    agendaUrl: null,
    summary: null,
    weightedTotal,
    ...overrides,
  };
}

describe("renderBriefingDigest", () => {
  it("limits output to the given limit (default 10) when given 12 items", () => {
    const items = Array.from({ length: 12 }, (_, i) => makeItem(i + 1));
    const { text } = renderBriefingDigest(items, { asOf: "2026-07-03T00:00:00Z" });

    // Top 10 items: ranks 1-10 should appear, but the 11th and 12th (lowest scores) should not
    expect(text).toContain("1. [KCMO]");
    expect(text).toContain("10. [KCMO]");
    expect(text).not.toContain("11. [KCMO]");
  });

  it("sorts items by weightedTotal descending", () => {
    const items = [makeItem(5), makeItem(20), makeItem(10)];
    const { text } = renderBriefingDigest(items, { limit: 3, asOf: "2026-07-03T00:00:00Z" });

    const rank1Pos = text.indexOf("1. [KCMO]");
    const rank2Pos = text.indexOf("2. [KCMO]");
    const rank3Pos = text.indexOf("3. [KCMO]");

    // Rank 1 should be score 20 (highest), rank 3 should be score 5 (lowest)
    const score20Pos = text.indexOf("https://legistar.com/meeting/20");
    const score5Pos = text.indexOf("https://legistar.com/meeting/5");

    expect(rank1Pos).toBeLessThan(rank2Pos);
    expect(rank2Pos).toBeLessThan(rank3Pos);
    // highest score appears first
    expect(score20Pos).toBeLessThan(score5Pos);
  });

  it("includes sourceUrl for every rendered item (source-link invariant)", () => {
    const urls = [
      "https://legistar.com/meeting/a",
      "https://legistar.com/meeting/b",
      "https://legistar.com/meeting/c",
    ];
    const items = urls.map((url, i) =>
      makeItem(i + 1, { sourceUrl: url }),
    );
    const { text } = renderBriefingDigest(items, { limit: 3, asOf: "2026-07-03T00:00:00Z" });

    for (const url of urls) {
      expect(text).toContain(`Source: ${url}`);
    }
  });

  it("subject includes the rendered item count", () => {
    const items = Array.from({ length: 6 }, (_, i) => makeItem(i + 1));
    const { subject } = renderBriefingDigest(items, {
      limit: 5,
      asOf: "2026-07-03T00:00:00Z",
    });
    expect(subject).toContain("top 5 items");
  });

  it("HTML contains no <script tags", () => {
    const items = [makeItem(10)];
    const { html } = renderBriefingDigest(items, { asOf: "2026-07-03T00:00:00Z" });
    expect(html).not.toContain("<script");
    expect(html).not.toContain("</script");
  });

  it("HTML-escapes & and < in item title", () => {
    const dangerous = 'Budget & <Rezoning>';
    const item = makeItem(1, { title: dangerous });
    const { html } = renderBriefingDigest([item], { asOf: "2026-07-03T00:00:00Z" });

    expect(html).toContain("Budget &amp; &lt;Rezoning&gt;");
    // Raw unescaped string must not appear literally
    expect(html).not.toContain(dangerous);
  });

  it("includes summary snippet when summary is provided", () => {
    const item = makeItem(5, {
      summary: "This is a test summary that describes the meeting agenda items.",
    });
    const { text } = renderBriefingDigest([item], { asOf: "2026-07-03T00:00:00Z" });
    expect(text).toContain("Summary: This is a test summary");
  });

  it("truncates long summaries to ~200 chars in text output", () => {
    const longSummary = "A".repeat(300);
    const item = makeItem(5, { summary: longSummary });
    const { text } = renderBriefingDigest([item], { asOf: "2026-07-03T00:00:00Z" });
    // The snippet should end with ellipsis and be shorter than the original
    expect(text).toContain("…");
    expect(text).not.toContain(longSummary);
  });
});
