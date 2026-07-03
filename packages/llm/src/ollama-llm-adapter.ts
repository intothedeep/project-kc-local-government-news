// Purpose: implements LlmPort using Ollama's /api/generate endpoint.
// Enforces two invariants on every call:
//   (1) summarize — meeting.sourceUrl must be non-empty (ADR-2 source-link invariant).
//   (2) tag — JSON shape must match expected structure; factors clamped to 0-5 ints.

import type {
  LlmPort,
  ReviewInput,
  ReviewResult,
  SummarizeInput,
  SummarizeResult,
  TagResult,
} from "@kc/domain";
import type { ScoreFactors } from "@kc/types";
import { LlmParseError, OllamaError } from "./errors";
import { buildReviewPrompt, buildSummaryPrompt, buildTagPrompt } from "./prompts";
import { callOllamaGenerate } from "./ollama-client";

function clamp05(n: unknown): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.min(5, Math.max(0, Math.round(n)));
}

function parseFactors(raw: unknown): Partial<ScoreFactors> {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("factors must be a non-null object");
  }
  const obj = raw as Record<string, unknown>;
  return {
    impactReach: clamp05(obj["impactReach"]),
    budgetSize: clamp05(obj["budgetSize"]),
    topicRisk: clamp05(obj["topicRisk"]),
    imminence: clamp05(obj["imminence"]),
    reversibility: clamp05(obj["reversibility"]),
  };
}

export function createOllamaLlmAdapter(cfg: {
  baseUrl: string;
  model: string;
}): LlmPort {
  return {
    async summarize(input: SummarizeInput): Promise<SummarizeResult> {
      const { sourceUrl } = input.meeting;
      if (!sourceUrl) {
        throw new OllamaError(
          0,
          cfg.model,
          "Meeting sourceUrl is empty — cannot produce a citable summary (ADR-2 invariant)",
        );
      }

      const prompt = buildSummaryPrompt(input);
      const text = await callOllamaGenerate(prompt, {
        baseUrl: cfg.baseUrl,
        model: cfg.model,
      });

      return { text, sourceUrl };
    },

    async tag(input: SummarizeInput): Promise<TagResult> {
      const prompt = buildTagPrompt(input);
      const raw = await callOllamaGenerate(prompt, {
        baseUrl: cfg.baseUrl,
        model: cfg.model,
        json: true,
      });

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new LlmParseError(
          raw,
          `Ollama tag response is not valid JSON: ${raw.slice(0, 120)}`,
        );
      }

      if (typeof parsed !== "object" || parsed === null) {
        throw new LlmParseError(raw, "Ollama tag response parsed to non-object");
      }

      const obj = parsed as Record<string, unknown>;

      if (
        !Array.isArray(obj["tags"]) ||
        !obj["tags"].every((t: unknown) => typeof t === "string")
      ) {
        throw new LlmParseError(raw, 'Tag response missing valid "tags" string array');
      }

      const tags = obj["tags"] as string[];

      let factors: Partial<ScoreFactors> | undefined;
      if (obj["factors"] !== undefined) {
        try {
          factors = parseFactors(obj["factors"]);
        } catch (e) {
          throw new LlmParseError(
            raw,
            `Tag response "factors" shape invalid: ${String(e)}`,
          );
        }
      }

      return { tags, factors };
    },

    async reviewSummary(input: ReviewInput): Promise<ReviewResult> {
      const prompt = buildReviewPrompt(input);
      const raw = await callOllamaGenerate(prompt, {
        baseUrl: cfg.baseUrl,
        model: cfg.model,
        json: true,
      });

      // Fail-safe: any parse/shape problem must NOT silently approve.
      // Government accuracy is risk #1 — doubt resolves to "flagged".
      const flagOnDoubt = (reason: string): ReviewResult => ({
        status: "flagged",
        reason,
        unsupportedClaims: [],
      });

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return flagOnDoubt(
          `Review response was not valid JSON: ${raw.slice(0, 120)}`,
        );
      }
      if (typeof parsed !== "object" || parsed === null) {
        return flagOnDoubt("Review response parsed to a non-object");
      }

      const obj = parsed as Record<string, unknown>;
      const status = obj["status"] === "approved" ? "approved" : "flagged";
      const reason =
        typeof obj["reason"] === "string" && obj["reason"].length > 0
          ? obj["reason"]
          : status === "approved"
            ? "All claims supported by the source document."
            : "Summary flagged for unsupported claims.";
      const unsupportedClaims = Array.isArray(obj["unsupportedClaims"])
        ? obj["unsupportedClaims"].filter(
            (c: unknown): c is string => typeof c === "string",
          )
        : [];

      // Consistency guard: "approved" with listed unsupported claims is a
      // contradiction — downgrade to flagged rather than trust the label.
      if (status === "approved" && unsupportedClaims.length > 0) {
        return {
          status: "flagged",
          reason: "Model approved but listed unsupported claims — downgraded.",
          unsupportedClaims,
        };
      }

      return { status, reason, unsupportedClaims };
    },
  };
}
