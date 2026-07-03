// Purpose: fast connectivity probe — run BEFORE migrate to confirm DATABASE_URL,
// SSL, and pooler mode actually connect. Prints the detected Supabase mode, the
// server version, and any app tables already present. Read-only; safe to re-run.
// Usage: pnpm --filter @kc/db check

import { env } from "@kc/config";
import { getClient, closeDb } from "./client";
import { classifyConnectionUrl } from "./connection-options";

async function main(): Promise<void> {
  const url = env.DATABASE_URL;
  if (url === undefined) {
    throw new Error(
      "DATABASE_URL is not set. Add your Supabase session-pooler URL to .env first.",
    );
  }

  const { isSupabase, isTransactionPooler } = classifyConnectionUrl(url);
  const mode = !isSupabase
    ? "non-Supabase"
    : isTransactionPooler
      ? "Supabase transaction pooler (6543, prepare:false)"
      : "Supabase session/direct (5432)";
  console.log(`Connecting — mode: ${mode}`);

  const sql = getClient();
  const rows = await sql<{ version: string }[]>`SELECT version()`;
  const version = rows[0]?.version ?? "unknown server";
  console.log(`Connected. ${version.split(",")[0]}`);

  const tables = await sql<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;
  const names = tables.map((t) => t.table_name);
  console.log(
    names.length > 0
      ? `Public tables: ${names.join(", ")}`
      : "Public tables: none yet (run `pnpm --filter @kc/db migrate`)",
  );
}

main()
  .catch((error: unknown) => {
    console.error("DB check failed:", error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
