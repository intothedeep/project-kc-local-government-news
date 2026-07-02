// Purpose: pure text extraction from raw bytes.
// Invariant: deterministic given the same bytes + contentType — no I/O.
// Supports PDF (via unpdf/pdf.js) and HTML (via regex stripping).
// All other content types throw DocumentExtractError.

import { getDocumentProxy, extractText } from "unpdf";
import { DocumentExtractError } from "./errors";

const EMPTY_URL = "<bytes>";

/** Returns true when bytes start with the PDF magic bytes `%PDF`. */
function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46    // F
  );
}

/** Returns true when bytes start with `<` (HTML/XML). */
function isHtmlBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 1 && bytes[0] === 0x3c; // <
}

/**
 * Strips HTML to plain text.
 * 1. Removes <script> and <style> blocks (including content).
 * 2. Replaces remaining tags with a space.
 * 3. Decodes basic HTML entities.
 * 4. Collapses whitespace.
 */
function stripHtml(html: string): string {
  let text = html;
  // Remove script/style blocks and their content
  text = text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ");
  // Replace remaining tags with space
  text = text.replace(/<[^>]+>/g, " ");
  // Decode basic entities (order matters: &amp; last to avoid double-decode)
  text = text.replace(/&nbsp;/gi, " ");
  text = text.replace(/&lt;/gi, "<");
  text = text.replace(/&gt;/gi, ">");
  text = text.replace(/&amp;/gi, "&");
  // Collapse whitespace
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Extracts plain text from raw bytes.
 * contentType is used as a hint when magic-byte detection is ambiguous.
 * PDF: detected by `%PDF` magic bytes OR contentType containing 'application/pdf'.
 * HTML: detected by leading `<` OR contentType containing 'text/html'.
 * Throws DocumentExtractError for unsupported types.
 */
export async function extractTextFromBytes(
  bytes: Uint8Array,
  contentType?: string,
): Promise<string> {
  const ct = contentType ?? "";

  const looksLikePdf = isPdfBytes(bytes) || ct.includes("application/pdf");
  const looksLikeHtml =
    !looksLikePdf && (isHtmlBytes(bytes) || ct.includes("text/html"));

  if (looksLikePdf) {
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: true });
    // Normalize: collapse whitespace runs to a single space, trim
    return text.replace(/\s+/g, " ").trim();
  }

  if (looksLikeHtml) {
    const decoder = new TextDecoder();
    return stripHtml(decoder.decode(bytes));
  }

  throw new DocumentExtractError(EMPTY_URL, "unsupported content type");
}
