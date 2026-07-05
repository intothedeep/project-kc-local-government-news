// Purpose: public API surface of @kc/ingest.
// Only exposes the adapter composition function and the supporting types.
// No DB imports; persistence is the caller's responsibility.

export { ingestLegistar } from "./adapters/legistar/ingest-legistar";
export type { LegistarEvent } from "./adapters/legistar/legistar-event";
export {
  LegistarFetchError,
  type FetchEventsOptions,
} from "./adapters/legistar/fetch-legistar-events";

export { fetchDocumentText } from "./adapters/document/fetch-document-text";
export { extractTextFromBytes } from "./adapters/document/extract-text";
export { DocumentFetchError, DocumentExtractError } from "./adapters/document/errors";
