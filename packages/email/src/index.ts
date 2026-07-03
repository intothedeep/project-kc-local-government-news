// Purpose: public API surface of @kc/email.
// renderBriefingDigest is the pure core; EmailPort + createEmailPort are the
// adapter boundary. Only these symbols are needed by pipeline consumers.

export { renderBriefingDigest } from "./render-digest";
export type { DigestItem, DigestOptions, DigestOutput } from "./render-digest";
export type { EmailPort, EmailMessage } from "./email-port";
export { createEmailPort } from "./create-email-port";
export { createConsoleEmailAdapter } from "./console-email-adapter";
