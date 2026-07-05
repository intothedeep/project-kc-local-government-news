import { describe, expect, it } from "vitest";
import type { Meeting } from "@kc/types";
import { computeWeightedScore } from "./score-meeting";
import { DEFAULT_WEIGHTS } from "./weights";
import { scoreMeetingFactors, scoreMeeting } from "./rule-based-score";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeMeeting(overrides: Partial<Meeting> = {}): Meeting {
  return {
    id: "test-id",
    jurisdictionId: "kcmo",
    committee: "City Council",
    title: "Test Meeting",
    purpose: null,
    startsAt: "2026-07-10T14:00:00Z",
    publishedAt: null,
    agendaUrl: null,
    minutesUrl: null,
    sourceUrl: "https://example.com",
    ...overrides,
  };
}

const AS_OF = "2026-07-02";

// ---------------------------------------------------------------------------
// High-risk budget meeting
// ---------------------------------------------------------------------------

describe("scoreMeetingFactors — high-risk budget meeting", () => {
  const meeting = makeMeeting({
    committee: "City Council",
    title: "Emergency appropriation $2.5 million for flood response",
    startsAt: "2026-07-04T10:00:00Z", // 2 days after AS_OF
  });

  it("topicRisk is >= 4", () => {
    const { factors } = scoreMeetingFactors(meeting, [], AS_OF);
    expect(factors.topicRisk).toBeGreaterThanOrEqual(4);
  });

  it("budgetSize is >= 3", () => {
    const { factors } = scoreMeetingFactors(meeting, [], AS_OF);
    expect(factors.budgetSize).toBeGreaterThanOrEqual(3);
  });

  it("ruleTags include fired topicRisk keywords", () => {
    const { ruleTags } = scoreMeetingFactors(meeting, [], AS_OF);
    const hasRiskTag =
      ruleTags.includes("emergency") || ruleTags.includes("flood");
    expect(hasRiskTag).toBe(true);
  });

  it("ruleTags include fired budgetSize keywords", () => {
    const { ruleTags } = scoreMeetingFactors(meeting, [], AS_OF);
    const hasBudgetTag =
      ruleTags.includes("appropriation") || ruleTags.includes("million");
    expect(hasBudgetTag).toBe(true);
  });

  it("passed-in tags are included in ruleTags", () => {
    const { ruleTags } = scoreMeetingFactors(
      meeting,
      ["budget-alert", "emergency"],
      AS_OF,
    );
    expect(ruleTags).toContain("budget-alert");
  });

  it("passed-in tags are de-duplicated in ruleTags", () => {
    const { ruleTags } = scoreMeetingFactors(
      meeting,
      ["emergency", "emergency"],
      AS_OF,
    );
    expect(ruleTags.filter((t) => t === "emergency").length).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Routine / low-impact meeting
// ---------------------------------------------------------------------------

describe("scoreMeetingFactors — routine proclamation meeting", () => {
  const meeting = makeMeeting({
    committee: "City Council",
    title: "Proclamation recognizing Volunteer Week",
    startsAt: "2026-08-15T10:00:00Z", // far future
  });

  it("topicRisk is low (0-1)", () => {
    const { factors } = scoreMeetingFactors(meeting, [], AS_OF);
    expect(factors.topicRisk).toBeLessThanOrEqual(1);
  });

  it("budgetSize is low (0-1)", () => {
    const { factors } = scoreMeetingFactors(meeting, [], AS_OF);
    expect(factors.budgetSize).toBeLessThanOrEqual(1);
  });

  it("reversibility is low (1)", () => {
    const { factors } = scoreMeetingFactors(meeting, [], AS_OF);
    expect(factors.reversibility).toBeLessThanOrEqual(1);
  });
});

// ---------------------------------------------------------------------------
// Imminence
// ---------------------------------------------------------------------------

describe("scoreImminence (via scoreMeetingFactors)", () => {
  const base = makeMeeting({ committee: "Planning", title: "Agenda review" });

  it("2 days out → imminence 5", () => {
    const { factors } = scoreMeetingFactors(
      { ...base, startsAt: "2026-07-04T10:00:00Z" },
      [],
      AS_OF,
    );
    expect(factors.imminence).toBe(5);
  });

  it("20 days out → imminence 2", () => {
    const { factors } = scoreMeetingFactors(
      { ...base, startsAt: "2026-07-22T10:00:00Z" },
      [],
      AS_OF,
    );
    expect(factors.imminence).toBe(2);
  });

  it("past meeting (before asOf) → imminence 0", () => {
    const { factors } = scoreMeetingFactors(
      { ...base, startsAt: "2026-07-01T10:00:00Z" },
      [],
      AS_OF,
    );
    expect(factors.imminence).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Factor bounds (all factors always within 0..5)
// ---------------------------------------------------------------------------

describe("factor bounds — always within [0, 5]", () => {
  const cases: Array<{ label: string; meeting: Meeting; tags: string[] }> = [
    {
      label: "high-risk budget",
      meeting: makeMeeting({
        committee: "City Council",
        title: "Emergency bond sale for demolition of permanent utility district",
        startsAt: "2026-07-03T10:00:00Z",
      }),
      tags: ["flood", "hazard", "procurement"],
    },
    {
      label: "routine proclamation",
      meeting: makeMeeting({
        committee: "Subcommittee",
        title: "Proclamation recognizing Volunteer Week informational update",
        startsAt: "2026-09-01T10:00:00Z",
      }),
      tags: [],
    },
    {
      label: "empty meeting",
      meeting: makeMeeting({
        committee: "",
        title: "",
        startsAt: "2026-07-05T10:00:00Z",
      }),
      tags: [],
    },
  ];

  for (const { label, meeting, tags } of cases) {
    it(`all factors in [0,5] — ${label}`, () => {
      const { factors } = scoreMeetingFactors(meeting, tags, AS_OF);
      for (const value of Object.values(factors)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(5);
      }
    });
  }
});

// ---------------------------------------------------------------------------
// scoreMeeting — weightedTotal consistency
// ---------------------------------------------------------------------------

describe("scoreMeeting", () => {
  it("weightedTotal equals computeWeightedScore(factors, DEFAULT_WEIGHTS)", () => {
    const meeting = makeMeeting({
      committee: "City Council",
      title: "Emergency appropriation $2.5 million for flood response",
      startsAt: "2026-07-04T10:00:00Z",
    });
    const { factors, weightedTotal } = scoreMeeting(
      meeting,
      ["public health"],
      AS_OF,
    );
    expect(weightedTotal).toBe(computeWeightedScore(factors, DEFAULT_WEIGHTS));
  });

  it("returns factors, ruleTags, and weightedTotal", () => {
    const meeting = makeMeeting({
      startsAt: "2026-07-05T10:00:00Z",
    });
    const result = scoreMeeting(meeting, ["tax"], AS_OF);
    expect(result).toHaveProperty("factors");
    expect(result).toHaveProperty("ruleTags");
    expect(result).toHaveProperty("weightedTotal");
    expect(typeof result.weightedTotal).toBe("number");
  });
});
