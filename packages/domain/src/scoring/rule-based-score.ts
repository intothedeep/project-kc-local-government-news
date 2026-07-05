// Purpose: rule-based factor scoring — derives each ScoreFactors field (0-5)
// from an auditable keyword/committee ruleset over meeting metadata.
// WHY transparent: ADR-5 mandates "publish scoring criteria" so journalists
// can inspect and challenge every score without a black-box model.
// No ML, no external deps, no hidden state. Purely deterministic.

import type { Meeting, ScoreFactors, WeightProfile } from "@kc/types";
import { computeWeightedScore } from "./score-meeting";
import { DEFAULT_WEIGHTS } from "./weights";

// ---------------------------------------------------------------------------
// Threshold constants — shared across web, pipeline, and email surfaces.
// ---------------------------------------------------------------------------

/** Minimum topicRisk score (0-5) that qualifies a meeting as "urgent alert". */
export const URGENT_TOPIC_RISK_THRESHOLD = 4;

// ---------------------------------------------------------------------------
// Auditable keyword lists (ADR-5: "publish scoring criteria")
// Each list is exported so callers and tests can verify the ruleset.
// ---------------------------------------------------------------------------

export const TOPIC_RISK_KEYWORDS = [
  "public health",
  "pandemic",
  "vaccine",
  "disaster",
  "emergency",
  "flood",
  "fire",
  "police",
  "safety",
  "hazard",
] as const;

export const BUDGET_KEYWORDS = [
  "budget",
  "appropriation",
  "bond",
  "contract",
  "procurement",
  "million",
  "tax",
] as const;

// City-wide reach raises impactReach; narrow/routine signals lower it.
export const CITY_WIDE_KEYWORDS = [
  "ordinance",
  "rezoning",
  "utility",
  "tax",
  "council",
] as const;

export const NARROW_KEYWORDS = [
  "proclamation",
  "recognition",
  "volunteer",
  "informational",
] as const;

// Hard-to-reverse decisions raise reversibility score.
export const HARD_REVERSE_KEYWORDS = [
  "bond",
  "sale",
  "demolition",
  "rezoning",
  "permanent",
  "contract award",
] as const;

// Routine/informational items lower reversibility score.
export const ROUTINE_KEYWORDS = [
  "informational",
  "presentation",
  "proclamation",
  "recognition",
  "update",
] as const;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Clamp a number to [0, 5]. */
function clamp(n: number): number {
  return Math.min(5, Math.max(0, n));
}

/** Returns elements of `keywords` that appear as substrings in `text`. */
function matchKeywords(
  text: string,
  keywords: readonly string[],
): string[] {
  return keywords.filter((kw) => text.includes(kw));
}

// ---------------------------------------------------------------------------
// Per-factor scorers — each returns { score: 0-5, matched: fired keywords }
// ---------------------------------------------------------------------------

/** topicRisk: 0 hits → 0; 1 → 2; 2 → 4; 3+ → 5 */
function scoreTopicRisk(
  text: string,
): { score: number; matched: string[] } {
  const matched = matchKeywords(text, TOPIC_RISK_KEYWORDS);
  const score = matched.length === 0 ? 0 : clamp(matched.length * 2);
  return { score, matched };
}

/** budgetSize: 0 hits → 0; 1 → 3; 2 → 4; 3+ → 5 */
function scoreBudgetSize(
  text: string,
): { score: number; matched: string[] } {
  const matched = matchKeywords(text, BUDGET_KEYWORDS);
  const score = matched.length === 0 ? 0 : clamp(matched.length + 2);
  return { score, matched };
}

/**
 * impactReach: narrow signals override to 1 (routine, low reach).
 * City-wide signals: 0 → 2; 1 → 3; 2 → 4; 3+ → 5.
 */
function scoreImpactReach(
  text: string,
): { score: number; matched: string[] } {
  const narrowMatched = matchKeywords(text, NARROW_KEYWORDS);
  if (narrowMatched.length > 0) {
    return { score: 1, matched: narrowMatched };
  }
  const cityWideMatched = matchKeywords(text, CITY_WIDE_KEYWORDS);
  const score = clamp(cityWideMatched.length + 2);
  return { score, matched: cityWideMatched };
}

/**
 * reversibility: routine signals override to 1 (easy to revisit).
 * Hard-to-reverse signals: 0 → 2; 1 → 3; 2 → 4; 3+ → 5.
 */
function scoreReversibility(
  text: string,
): { score: number; matched: string[] } {
  const routineMatched = matchKeywords(text, ROUTINE_KEYWORDS);
  if (routineMatched.length > 0) {
    return { score: 1, matched: routineMatched };
  }
  const hardMatched = matchKeywords(text, HARD_REVERSE_KEYWORDS);
  const score = clamp(hardMatched.length + 2);
  return { score, matched: hardMatched };
}

/**
 * imminence: derived from days between asOf (ISO date) and startsAt (ISO date).
 * past → 0; ≤3d → 5; ≤7d → 4; ≤14d → 3; ≤30d → 2; else → 1.
 */
function scoreImminence(
  asOf: string,
  startsAt: string,
): { score: number; matched: string[] } {
  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  const days =
    (new Date(startsAt).getTime() - new Date(asOf).getTime()) / MS_PER_DAY;

  let score: number;
  if (days < 0) {
    score = 0;
  } else if (days <= 3) {
    score = 5;
  } else if (days <= 7) {
    score = 4;
  } else if (days <= 14) {
    score = 3;
  } else if (days <= 30) {
    score = 2;
  } else {
    score = 1;
  }

  return { score, matched: [] };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Derive all five ScoreFactors from meeting metadata + caller-supplied tags.
 * `asOf` is an ISO date string (e.g. "2026-07-02") used to compute imminence;
 * never call Date.now() here — caller controls the reference point.
 *
 * Returns:
 * - `factors`: each factor 0-5, deterministic.
 * - `ruleTags`: de-duplicated union of fired keywords + the supplied `tags`.
 */
export function scoreMeetingFactors(
  meeting: Meeting,
  tags: string[],
  asOf: string,
): { factors: ScoreFactors; ruleTags: string[] } {
  // Build a single lowercase search surface from committee, title, and tags.
  const text = [
    meeting.committee.toLowerCase(),
    meeting.title.toLowerCase(),
    ...tags.map((t) => t.toLowerCase()),
  ].join(" ");

  const topicRisk = scoreTopicRisk(text);
  const budgetSize = scoreBudgetSize(text);
  const impactReach = scoreImpactReach(text);
  const reversibility = scoreReversibility(text);
  const imminence = scoreImminence(asOf, meeting.startsAt);

  const factors: ScoreFactors = {
    topicRisk: topicRisk.score,
    budgetSize: budgetSize.score,
    impactReach: impactReach.score,
    reversibility: reversibility.score,
    imminence: imminence.score,
  };

  // Collect every keyword that influenced the score, merge with caller tags.
  const fired = [
    ...topicRisk.matched,
    ...budgetSize.matched,
    ...impactReach.matched,
    ...reversibility.matched,
    ...tags,
  ];
  const ruleTags = [...new Set(fired)];

  return { factors, ruleTags };
}

/**
 * Convenience: score a meeting and compute the weighted total in one call.
 * Composes `scoreMeetingFactors` with `computeWeightedScore`.
 */
export function scoreMeeting(
  meeting: Meeting,
  tags: string[],
  asOf: string,
  weights: WeightProfile = DEFAULT_WEIGHTS,
): { factors: ScoreFactors; ruleTags: string[]; weightedTotal: number } {
  const { factors, ruleTags } = scoreMeetingFactors(meeting, tags, asOf);
  const weightedTotal = computeWeightedScore(factors, weights);
  return { factors, ruleTags, weightedTotal };
}
