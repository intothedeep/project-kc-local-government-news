// Purpose: typed error classes for the document adapter.
// DocumentFetchError covers HTTP/network failures; DocumentExtractError covers
// text extraction failures (unsupported format, corrupt data, etc.).
// Mirrors the LegistarFetchError pattern: typed fields for caller handling.

export class DocumentFetchError extends Error {
  constructor(
    public readonly url: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "DocumentFetchError";
  }
}

export class DocumentExtractError extends Error {
  constructor(
    public readonly url: string,
    public readonly reason: string,
  ) {
    super(`Document extraction failed for "${url}": ${reason}`);
    this.name = "DocumentExtractError";
  }
}
