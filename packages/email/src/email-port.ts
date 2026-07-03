// Purpose: EmailPort interface — the boundary between pure digest rendering
// and the side-effectful sending layer. Keeps domain logic free of SDK deps.
// Adapter pattern per ADR-2: swap implementations without touching callers.

export interface EmailMessage {
  to: string;
  from: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailPort {
  send(msg: EmailMessage): Promise<void>;
}
