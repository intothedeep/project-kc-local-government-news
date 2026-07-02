// Purpose: the ONLY I/O boundary in @kc/llm.
// POSTs to Ollama's /api/generate endpoint and returns the response text.
// All other modules in this package are pure functions.
// Side effects: network I/O, AbortController timer.

import { OllamaError } from "./errors";

const TIMEOUT_MS = 60_000;

interface OllamaGenerateResponse {
  response: string;
}

export interface CallOllamaOpts {
  baseUrl: string;
  model: string;
  json?: boolean;
}

/**
 * Calls POST ${baseUrl}/api/generate with temperature 0 (deterministic).
 * Throws OllamaError on network failure or non-2xx status.
 * Returns the raw `.response` string from Ollama's JSON body.
 */
export async function callOllamaGenerate(
  prompt: string,
  opts: CallOllamaOpts,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const url = `${opts.baseUrl}/api/generate`;

  const bodyObj: Record<string, unknown> = {
    model: opts.model,
    prompt,
    stream: false,
    // think:false suppresses the reasoning preamble on thinking-capable models
    // (e.g. gemma4) — without it, format:"json" yields a {"thought":...} wrapper
    // that breaks structured parsing. Also keeps output deterministic.
    think: false,
    options: { temperature: 0 },
  };
  if (opts.json === true) {
    bodyObj["format"] = "json";
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyObj),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    throw new OllamaError(
      0,
      opts.model,
      `Network error calling Ollama at ${url}: ${String(err)}`,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new OllamaError(
      response.status,
      opts.model,
      `Ollama returned HTTP ${response.status} for model "${opts.model}"`,
    );
  }

  const json = (await response.json()) as OllamaGenerateResponse;
  return json.response;
}
