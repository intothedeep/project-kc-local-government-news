// Purpose: unit tests for the Ollama LlmPort adapter.
// Stubs fetch (via vi.stubGlobal) so no real network is touched.
// Verifies: sourceUrl invariant, JSON parsing, error discrimination.

import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReviewInput, SummarizeInput } from "@kc/domain";
import { createOllamaLlmAdapter } from "./ollama-llm-adapter";
import { LlmParseError, OllamaError } from "./errors";

const ADAPTER_CFG = { baseUrl: "http://localhost:11434", model: "qwen2.5" };

const sampleInput: SummarizeInput = {
  meeting: {
    id: "test-001",
    jurisdictionId: "kcmo",
    committee: "City Council",
    title: "Regular Meeting",
    purpose: null,
    startsAt: "2025-09-10T18:00:00",
    publishedAt: null,
    agendaUrl: null,
    minutesUrl: null,
    sourceUrl: "https://kcmo.legistar.com/MeetingDetail.aspx?ID=1",
  },
  documentText: "The council will vote on a $2M infrastructure appropriation.",
};

function stubFetchOk(responseText: string): void {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ response: responseText }),
    }) as unknown as typeof fetch,
  );
}

function stubFetchError(status: number): void {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status,
      json: () => Promise.resolve({}),
    }) as unknown as typeof fetch,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("createOllamaLlmAdapter — summarize", () => {
  it("returns text and echoes sourceUrl from the meeting", async () => {
    stubFetchOk("A council meeting about infrastructure.");
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.summarize(sampleInput);
    expect(result.text).toBe("A council meeting about infrastructure.");
    expect(result.sourceUrl).toBe(sampleInput.meeting.sourceUrl);
  });

  it("throws OllamaError when meeting.sourceUrl is empty", async () => {
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const inputNoUrl: SummarizeInput = {
      ...sampleInput,
      meeting: { ...sampleInput.meeting, sourceUrl: "" },
    };
    await expect(adapter.summarize(inputNoUrl)).rejects.toThrow(OllamaError);
  });

  it("throws OllamaError on non-2xx Ollama response", async () => {
    stubFetchError(503);
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    await expect(adapter.summarize(sampleInput)).rejects.toThrow(OllamaError);
    await expect(adapter.summarize(sampleInput)).rejects.toMatchObject({ status: 503 });
  });
});

describe("createOllamaLlmAdapter — tag", () => {
  const validTagResponse = JSON.stringify({
    tags: ["budget", "infrastructure"],
    factors: {
      impactReach: 4,
      budgetSize: 5,
      topicRisk: 2,
      imminence: 3,
      reversibility: 1,
    },
  });

  it("returns parsed TagResult with clamped integer factors", async () => {
    stubFetchOk(validTagResponse);
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.tag(sampleInput);
    expect(result.tags).toEqual(["budget", "infrastructure"]);
    expect(result.factors?.impactReach).toBe(4);
    expect(result.factors?.budgetSize).toBe(5);
    expect(result.factors?.topicRisk).toBe(2);
    expect(result.factors?.imminence).toBe(3);
    expect(result.factors?.reversibility).toBe(1);
  });

  it("clamps out-of-range factor values to 0-5", async () => {
    const clamped = JSON.stringify({
      tags: ["zoning"],
      factors: { impactReach: 10, budgetSize: -3, topicRisk: 3, imminence: 2.7, reversibility: 0 },
    });
    stubFetchOk(clamped);
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.tag(sampleInput);
    expect(result.factors?.impactReach).toBe(5);
    expect(result.factors?.budgetSize).toBe(0);
    expect(result.factors?.imminence).toBe(3);
  });

  it("throws LlmParseError on malformed JSON", async () => {
    stubFetchOk("not json at all {{{");
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    await expect(adapter.tag(sampleInput)).rejects.toThrow(LlmParseError);
  });

  it("throws LlmParseError when tags array is missing", async () => {
    stubFetchOk(JSON.stringify({ factors: { impactReach: 1, budgetSize: 1, topicRisk: 1, imminence: 1, reversibility: 1 } }));
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    await expect(adapter.tag(sampleInput)).rejects.toThrow(LlmParseError);
  });

  it("throws OllamaError on non-2xx Ollama response", async () => {
    stubFetchError(500);
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    await expect(adapter.tag(sampleInput)).rejects.toThrow(OllamaError);
  });
});

describe("createOllamaLlmAdapter — reviewSummary", () => {
  const reviewInput: ReviewInput = {
    meeting: sampleInput.meeting,
    summaryText: "The council will vote on a $2M infrastructure appropriation.",
    documentText: sampleInput.documentText,
  };

  it("returns approved when the model approves with no unsupported claims", async () => {
    stubFetchOk(
      JSON.stringify({ status: "approved", reason: "All supported.", unsupportedClaims: [] }),
    );
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.reviewSummary(reviewInput);
    expect(result.status).toBe("approved");
    expect(result.unsupportedClaims).toEqual([]);
  });

  it("returns flagged with the listed unsupported claims", async () => {
    stubFetchOk(
      JSON.stringify({
        status: "flagged",
        reason: "One claim invented.",
        unsupportedClaims: ["The mayor resigned."],
      }),
    );
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.reviewSummary(reviewInput);
    expect(result.status).toBe("flagged");
    expect(result.unsupportedClaims).toEqual(["The mayor resigned."]);
  });

  it("fail-safe: flags (never throws) on malformed JSON", async () => {
    stubFetchOk("not json {{{");
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.reviewSummary(reviewInput);
    expect(result.status).toBe("flagged");
    expect(result.reason).toMatch(/not valid JSON/i);
  });

  it("downgrades a contradictory 'approved' with listed claims to flagged", async () => {
    stubFetchOk(
      JSON.stringify({
        status: "approved",
        reason: "looks fine",
        unsupportedClaims: ["An unsupported claim slipped through."],
      }),
    );
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.reviewSummary(reviewInput);
    expect(result.status).toBe("flagged");
    expect(result.unsupportedClaims).toHaveLength(1);
  });

  it("fail-safe: unknown status value resolves to flagged", async () => {
    stubFetchOk(JSON.stringify({ status: "maybe", reason: "n/a", unsupportedClaims: [] }));
    const adapter = createOllamaLlmAdapter(ADAPTER_CFG);
    const result = await adapter.reviewSummary(reviewInput);
    expect(result.status).toBe("flagged");
  });
});
