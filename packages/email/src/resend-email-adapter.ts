// Purpose: stub for the Resend email provider — escalation path once a real
// RESEND_API_KEY is available. Throws on send() so misconfigured deployments
// fail loudly rather than silently dropping mail. Adding real impl:
// `uv add resend` (or npm equivalent) + handle API call in send().

import type { EmailPort } from "./email-port";

interface ResendConfig {
  apiKey: string;
  from: string;
}

export function createResendEmailAdapter(_cfg: ResendConfig): EmailPort {
  return {
    async send(): Promise<void> {
      throw new Error(
        "Resend email provider not implemented yet (escalation path — set RESEND_API_KEY)",
      );
    },
  };
}
