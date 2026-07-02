// Purpose: unit tests for callOllamaGenerate (the sole I/O boundary).
// Uses vi.stubGlobal to avoid any real network calls.

import { afterEach, describe, expect, it, vi } from "vitest";
import { callOllamaGenerate } from "./ollama-client";
import { OllamaError } from "./errors";

const BASE_OPTS = {
  baseUrl: "http://localhost:11434",
  model: "qwen2.5",
};

function makeFetchStub(status: number, body: unknown): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as unknown as typeof fetch;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("callOllamaGenerate", () => {
  it("returns the response string on 200", async () => {
    vi.stubGlobal("fetch", makeFetchStub(200, { response: "Great summary." }));
    const result = await callOllamaGenerate("test prompt", BASE_OPTS);
    expect(result).toBe("Great summary.");
  });

  it("throws OllamaError with correct status on non-2xx", async () => {
    vi.stubGlobal("fetch", makeFetchStub(500, {}));
    await expect(callOllamaGenerate("prompt", BASE_OPTS)).rejects.toThrow(OllamaError);
    await expect(callOllamaGenerate("prompt", BASE_OPTS)).rejects.toMatchObject({
      status: 500,
      model: "qwen2.5",
    });
  });

  it("throws OllamaError with status 0 on network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("ECONNREFUSED")) as unknown as typeof fetch,
    );
    await expect(callOllamaGenerate("prompt", BASE_OPTS)).rejects.toThrow(OllamaError);
    await expect(callOllamaGenerate("prompt", BASE_OPTS)).rejects.toMatchObject({
      status: 0,
    });
  });

  it("passes json format flag when opts.json is true", async () => {
    let capturedBody: string | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, init: RequestInit) => {
        capturedBody = init.body as string;
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ response: "{}" }),
        });
      }) as unknown as typeof fetch,
    );
    await callOllamaGenerate("prompt", { ...BASE_OPTS, json: true });
    const body = JSON.parse(capturedBody ?? "{}") as Record<string, unknown>;
    expect(body["format"]).toBe("json");
  });
});
