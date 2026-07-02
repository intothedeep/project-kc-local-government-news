// Purpose: live smoke test for fetchDocumentText.
// Hits the network — not a unit test. Validates real PDF extraction end-to-end.
// Usage: pnpm --filter @kc/ingest run extract:smoke [url]
// Default URL: a real KCMO City Council agenda PDF from the captured fixtures.

import { fetchDocumentText } from "./fetch-document-text";

const DEFAULT_URL =
  "http://kansascity.legistar1.com/kansascity/meetings/2022/3/1782_A_Council_22-03-10_Docket_-_City_Council.pdf";

const url = process.argv[2] ?? DEFAULT_URL;

console.log(`Fetching: ${url}\n`);

const text = await fetchDocumentText(url);

console.log(`Char count: ${text.length}`);
console.log(`\nFirst 600 chars:\n${text.slice(0, 600)}`);
