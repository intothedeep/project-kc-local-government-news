// Purpose: derive postgres.js connection options from the DATABASE_URL, honoring
// Supabase's connection rules (latest docs, 2026-07):
//   - SSL is required for Supabase — enable it whenever the host is a Supabase host.
//   - The transaction-mode Supavisor pooler (port 6543) does NOT support prepared
//     statements, so prepare must be disabled there. Session pooler / direct (5432)
//     support them, so we leave prepare on for the perf win.
// Pure function (no I/O) so the mode logic is unit-testable without a live DB.

import type { Options, PostgresType } from "postgres";

export interface SupabaseConnMeta {
  isSupabase: boolean;
  isTransactionPooler: boolean;
}

/** Classify a connection URL by Supabase host + pooler port. Never throws. */
export function classifyConnectionUrl(url: string): SupabaseConnMeta {
  let host = "";
  let port = "";
  try {
    const u = new URL(url);
    host = u.hostname;
    port = u.port;
  } catch {
    // Unparseable URL — treat as a plain, non-Supabase connection.
    return { isSupabase: false, isTransactionPooler: false };
  }
  const isSupabase =
    host.endsWith(".supabase.co") || host.endsWith(".supabase.com");
  // Supavisor transaction mode is served on 6543 (session/direct use 5432).
  const isTransactionPooler = port === "6543";
  return { isSupabase, isTransactionPooler };
}

/** Build postgres.js options for a URL, applying Supabase SSL + pooler rules. */
export function buildConnectionOptions(
  url: string,
): Options<Record<string, PostgresType>> {
  const { isSupabase, isTransactionPooler } = classifyConnectionUrl(url);
  const options: Options<Record<string, PostgresType>> = {};
  // Supabase mandates SSL. 'require' negotiates TLS without pinning the CA —
  // adequate for dev; swap to a cert object for verify-full in production.
  if (isSupabase) options.ssl = "require";
  // Transaction pooler cannot prepare statements — disable to avoid runtime errors.
  if (isTransactionPooler) options.prepare = false;
  return options;
}
