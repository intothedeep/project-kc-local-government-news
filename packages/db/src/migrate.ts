// Purpose: one-shot migration runner executed via `pnpm --filter @kc/db migrate`.
// Reads every *.sql file from migrations/ in sorted filename order and runs each
// against the configured database. Idempotent when SQL uses IF NOT EXISTS.
// Run via tsx (no compile step needed): tsx src/migrate.ts

import { readdir, readFile } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { getClient, closeDb } from "./client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const MIGRATIONS_DIR = resolve(__dirname, "../migrations");

async function runMigrations(): Promise<void> {
  const sql = getClient();

  const allFiles = await readdir(MIGRATIONS_DIR);
  const sqlFiles = allFiles.filter((f) => f.endsWith(".sql")).sort();

  for (const file of sqlFiles) {
    const filePath = join(MIGRATIONS_DIR, file);
    const content = await readFile(filePath, "utf-8");
    console.log(`Running migration: ${file}`);
    await sql.unsafe(content);
    console.log(`Done: ${file}`);
  }
}

runMigrations()
  .then(() => {
    console.log("All migrations complete.");
  })
  .catch((err: unknown) => {
    console.error("Migration failed:", err);
    process.exit(1);
  })
  .finally(() => closeDb());
