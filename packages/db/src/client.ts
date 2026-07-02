// Purpose: lazily initialise the postgres connection from DATABASE_URL.
// Isolates all network side-effects: the rest of the codebase calls getClient()
// and never touches postgres directly. The client is NOT created at import time
// so typecheck and test runs never require a live database.

import postgres from "postgres";
import { env } from "@kc/config";

let _sql: ReturnType<typeof postgres> | undefined;

export function getClient(): ReturnType<typeof postgres> {
  if (_sql === undefined) {
    const url = env.DATABASE_URL;
    if (url === undefined) {
      throw new Error(
        "DATABASE_URL is not configured. Set it in .env before using the database.",
      );
    }
    _sql = postgres(url);
  }
  return _sql;
}

export async function closeDb(): Promise<void> {
  if (_sql !== undefined) {
    await _sql.end();
    _sql = undefined;
  }
}
