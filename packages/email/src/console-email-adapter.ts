// Purpose: dry-run EmailPort that logs the message to console without network
// calls. Default local adapter — no API key required. Useful for pipeline
// verification and CI environments where a real mailer is unnecessary.

import type { EmailPort, EmailMessage } from "./email-port";

export function createConsoleEmailAdapter(): EmailPort {
  return {
    async send(msg: EmailMessage): Promise<void> {
      // eslint-disable-next-line no-console
      console.log(`[EmailPort/console] To: ${msg.to} | From: ${msg.from} | Subject: ${msg.subject}`);
      // eslint-disable-next-line no-console
      console.log(msg.text);
    },
  };
}
