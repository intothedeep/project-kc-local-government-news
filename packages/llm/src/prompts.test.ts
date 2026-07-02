// Purpose: unit tests for pure prompt builders.
// No I/O — deterministic given the fixture input.

import { describe, expect, it } from "vitest";
import type { SummarizeInput } from "@kc/domain";
import { buildSummaryPrompt, buildTagPrompt } from "./prompts";

const sampleInput: SummarizeInput = {
  meeting: {
    id: "test-001",
    jurisdictionId: "kcmo",
    committee: "Finance Committee",
    title: "Budget Review Q3",
    purpose: null,
    startsAt: "2025-09-10T14:00:00",
    agendaUrl: null,
    minutesUrl: null,
    sourceUrl: "https://kcmo.legistar.com/MeetingDetail.aspx?ID=42",
  },
  documentText: "The committee will review the Q3 budget allocation totaling $1.2M.",
};

describe("buildSummaryPrompt", () => {
  it("contains anti-hallucination / source-only instruction", () => {
    const prompt = buildSummaryPrompt(sampleInput);
    expect(prompt).toMatch(/ONLY using the document text/i);
    expect(prompt).toMatch(/Do NOT invent/i);
    expect(prompt).toMatch(/insufficient/i);
  });

  it("embeds meeting title, committee, date, and sourceUrl", () => {
    const prompt = buildSummaryPrompt(sampleInput);
    expect(prompt).toContain("Budget Review Q3");
    expect(prompt).toContain("Finance Committee");
    expect(prompt).toContain("2025-09-10T14:00:00");
    expect(prompt).toContain("https://kcmo.legistar.com/MeetingDetail.aspx?ID=42");
  });

  it("embeds the document text", () => {
    const prompt = buildSummaryPrompt(sampleInput);
    expect(prompt).toContain(sampleInput.documentText);
  });
});

describe("buildTagPrompt", () => {
  it("demands strict JSON output", () => {
    const prompt = buildTagPrompt(sampleInput);
    expect(prompt).toMatch(/STRICT JSON/i);
    expect(prompt).toMatch(/no explanation/i);
  });

  it("specifies all five ScoreFactors keys", () => {
    const prompt = buildTagPrompt(sampleInput);
    expect(prompt).toContain("impactReach");
    expect(prompt).toContain("budgetSize");
    expect(prompt).toContain("topicRisk");
    expect(prompt).toContain("imminence");
    expect(prompt).toContain("reversibility");
  });

  it("mentions tags array in the schema", () => {
    const prompt = buildTagPrompt(sampleInput);
    expect(prompt).toContain('"tags"');
  });

  it("embeds meeting context", () => {
    const prompt = buildTagPrompt(sampleInput);
    expect(prompt).toContain("Budget Review Q3");
    expect(prompt).toContain("Finance Committee");
  });
});
