// Purpose: tests for the EmailPort factory.
// Verifies: console adapter is returned and callable; resend stub surfaces
// the not-implemented error on send().

import { describe, it, expect } from "vitest";
import type { Env } from "@kc/config";
import { createEmailPort } from "./create-email-port";
import type { EmailMessage } from "./email-port";

/** Minimal Env fixture — only the email fields matter here. */
function makeEnv(provider: "console" | "resend"): Env {
  return {
    NODE_ENV: "test",
    DATABASE_URL: undefined,
    LLM_PROVIDER: "ollama",
    LLM_MODEL: "gemma4:12b",
    OLLAMA_BASE_URL: "http://localhost:11434",
    EMAIL_PROVIDER: provider,
    EMAIL_FROM: "briefing@kclocalgov.news",
    EMAIL_TO: "test@example.com",
    RESEND_API_KEY: undefined,
  } as Env;
}

const testMsg: EmailMessage = {
  to: "test@example.com",
  from: "briefing@kclocalgov.news",
  subject: "Test",
  text: "body",
  html: "<p>body</p>",
};

describe("createEmailPort", () => {
  it("returns console adapter with a callable send function", () => {
    const port = createEmailPort(makeEnv("console"));
    expect(typeof port.send).toBe("function");
  });

  it("console adapter send() resolves without error", async () => {
    const port = createEmailPort(makeEnv("console"));
    await expect(port.send(testMsg)).resolves.toBeUndefined();
  });

  it("resend adapter send() rejects with the not-implemented error", async () => {
    const port = createEmailPort(makeEnv("resend"));
    await expect(port.send(testMsg)).rejects.toThrow(
      "Resend email provider not implemented yet (escalation path — set RESEND_API_KEY)",
    );
  });
});
