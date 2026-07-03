// Purpose: pure briefing digest renderer — converts ranked DigestItems into
// subject + plain-text + HTML email content. No side effects, no Date.now()
// (asOf injected by caller so output is fully deterministic).
// INVARIANT: every rendered item includes its sourceUrl (anti-hallucination
// rule — government info requires traceable source links per 2021 review req).

export interface DigestItem {
  jurisdictionName: string;
  committee: string;
  title: string;
  startsAt: string;
  /** Direct link to the source meeting record — mandatory per source-link rule. */
  sourceUrl: string;
  agendaUrl: string | null;
  summary: string | null;
  weightedTotal: number;
}

export interface DigestOptions {
  limit?: number;
  heading?: string;
  asOf?: string;
}

export interface DigestOutput {
  subject: string;
  text: string;
  html: string;
}

const DEFAULT_LIMIT = 10;
const SNIPPET_MAX = 200;

/** Escape HTML special characters to prevent injection in email HTML bodies. */
function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/** Returns first ~200 chars of summary trimmed to a word boundary, or "". */
function summarySnippet(summary: string | null): string {
  if (summary === null || summary.length === 0) return "";
  if (summary.length <= SNIPPET_MAX) return summary;
  const cut = summary.slice(0, SNIPPET_MAX);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut) + "…";
}

/** Returns the date portion of an ISO string (YYYY-MM-DD). Pure, no locale. */
function isoDate(iso: string): string {
  return iso.slice(0, 10);
}

function buildText(items: DigestItem[], heading: string, asOf: string): string {
  const sep = "=".repeat(60);
  const lines: string[] = [heading, `As of ${isoDate(asOf)}`, sep, ""];

  items.forEach((item, i) => {
    const rank = i + 1;
    const snippet = summarySnippet(item.summary);
    lines.push(`${rank}. [${item.jurisdictionName}] ${item.committee}`);
    lines.push(`   ${item.title}`);
    lines.push(`   Date: ${isoDate(item.startsAt)}`);
    lines.push(`   Priority score: ${item.weightedTotal.toFixed(2)}`);
    if (snippet.length > 0) {
      lines.push(`   Summary: ${snippet}`);
    }
    // SOURCE LINK INVARIANT — always emitted (government anti-hallucination rule)
    lines.push(`   Source: ${item.sourceUrl}`);
    if (item.agendaUrl !== null) {
      lines.push(`   Agenda: ${item.agendaUrl}`);
    }
    lines.push("");
  });

  lines.push("---");
  lines.push("KC Local Government News · briefing@kclocalgov.news");
  return lines.join("\n");
}

function buildHtml(items: DigestItem[], heading: string, asOf: string): string {
  const itemsHtml = items
    .map((item, i) => {
      const rank = i + 1;
      const snippet = summarySnippet(item.summary);
      const agendaEl =
        item.agendaUrl !== null
          ? ` &nbsp;&middot;&nbsp; <a href="${escapeHtml(item.agendaUrl)}" style="color:#1d70b8">Agenda</a>`
          : "";
      const summaryEl =
        snippet.length > 0
          ? `<p style="font-size:13px;color:#333;margin:0 0 8px">${escapeHtml(snippet)}</p>`
          : "";

      return [
        `<div style="margin-bottom:20px;padding:12px;border:1px solid #e0e0e0;border-radius:4px">`,
        `<p style="font-size:11px;color:#666;margin:0 0 4px">#${rank} &middot; ${escapeHtml(item.jurisdictionName)} / ${escapeHtml(item.committee)}</p>`,
        `<p style="font-weight:bold;font-size:15px;color:#1a1a2e;margin:0 0 4px">${escapeHtml(item.title)}</p>`,
        `<p style="font-size:12px;color:#555;margin:0 0 6px">Date: ${escapeHtml(isoDate(item.startsAt))} &nbsp;&middot;&nbsp; Score: ${item.weightedTotal.toFixed(2)}</p>`,
        summaryEl,
        `<p style="font-size:12px;margin:0"><a href="${escapeHtml(item.sourceUrl)}" style="color:#1d70b8">Source</a>${agendaEl}</p>`,
        `</div>`,
      ].join("\n");
    })
    .join("\n");

  return [
    `<!DOCTYPE html><html lang="en">`,
    `<head><meta charset="UTF-8"><title>${escapeHtml(heading)}</title></head>`,
    `<body>`,
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto">`,
    `<h1 style="font-size:20px;color:#1a1a2e;border-bottom:2px solid #e63946;padding-bottom:8px">${escapeHtml(heading)}</h1>`,
    `<p style="color:#555;font-size:13px;margin:0 0 16px">As of ${escapeHtml(isoDate(asOf))}</p>`,
    itemsHtml,
    `<p style="font-size:11px;color:#999;border-top:1px solid #e0e0e0;padding-top:8px;margin-top:16px">`,
    `KC Local Government News &middot; <a href="mailto:briefing@kclocalgov.news" style="color:#999">briefing@kclocalgov.news</a>`,
    `</p>`,
    `</div>`,
    `</body></html>`,
  ].join("\n");
}

/**
 * Renders a priority-ranked briefing digest.
 * Items are sorted by weightedTotal DESC and trimmed to `limit` (default 10).
 * `asOf` and `heading` are injected — never read Date.now() here.
 *
 * Invariant: every item in text and HTML includes its `sourceUrl`.
 */
export function renderBriefingDigest(
  items: DigestItem[],
  opts: DigestOptions = {},
): DigestOutput {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const asOf = opts.asOf ?? "";
  const heading = opts.heading ?? "KC Local Government Briefing";

  const sorted = [...items].sort((a, b) => b.weightedTotal - a.weightedTotal);
  const top = sorted.slice(0, limit);
  const n = top.length;

  const subject = `KC Gov Briefing — top ${n} items (${isoDate(asOf)})`;
  const text = buildText(top, heading, asOf);
  const html = buildHtml(top, heading, asOf);

  return { subject, text, html };
}
