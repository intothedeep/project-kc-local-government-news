// Purpose: typed error classes for the LLM adapter boundary.
// Separate from business logic so callers can discriminate errors precisely
// without catching generic Error instances.

export class OllamaError extends Error {
  constructor(
    public readonly status: number,
    public readonly model: string,
    message: string,
  ) {
    super(message);
    this.name = "OllamaError";
  }
}

export class LlmParseError extends Error {
  constructor(
    public readonly raw: string,
    message: string,
  ) {
    super(message);
    this.name = "LlmParseError";
  }
}
