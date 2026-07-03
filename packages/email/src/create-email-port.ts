// Purpose: strategy factory that selects the EmailPort implementation from env.
// 'console' is the built adapter (no API key); 'resend' is the escalation stub.
// Adding a new provider = add a case here + a new adapter module.
// Mirrors createLlmPort pattern (ADR-2 Adapter pattern).

import type { Env } from "@kc/config";
import type { EmailPort } from "./email-port";
import { createConsoleEmailAdapter } from "./console-email-adapter";
import { createResendEmailAdapter } from "./resend-email-adapter";

export function createEmailPort(env: Env): EmailPort {
  switch (env.EMAIL_PROVIDER) {
    case "console":
      return createConsoleEmailAdapter();
    case "resend":
      return createResendEmailAdapter({
        apiKey: env.RESEND_API_KEY ?? "",
        from: env.EMAIL_FROM,
      });
  }
}
