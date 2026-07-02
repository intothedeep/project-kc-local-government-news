// Purpose: the ONLY I/O boundary for the document adapter.
// Fetches a remote document (PDF or HTML) and delegates text extraction
// to the pure extractTextFromBytes function. Errors are typed for callers.

import { DocumentFetchError } from "./errors";
import { extractTextFromBytes } from "./extract-text";

const TIMEOUT_MS = 30_000;

/**
 * Fetches a document at the given URL and returns its extracted plain text.
 * Uses global fetch with a 30-second AbortController timeout.
 * Non-2xx responses throw DocumentFetchError.
 * Extraction errors from extractTextFromBytes propagate to the caller as-is.
 */
export async function fetchDocumentText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (err) {
    clearTimeout(timer);
    throw new DocumentFetchError(url, 0, `Network error fetching "${url}": ${String(err)}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new DocumentFetchError(
      url,
      response.status,
      `Document fetch returned HTTP ${response.status} for "${url}"`,
    );
  }

  const contentType = response.headers.get("content-type") ?? undefined;
  const buf = await response.arrayBuffer();
  const bytes = new Uint8Array(buf);

  return extractTextFromBytes(bytes, contentType);
}
