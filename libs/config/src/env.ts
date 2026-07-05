// Purpose: single boundary that reads process.env, validates it, and exposes
// typed constants. Side effect (env read) is isolated here so the rest of the
// codebase imports frozen config instead of touching process.env.
// Precedence: environment variables > defaults (config-file layer added later).

import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

// Load the monorepo-root .env into process.env before validating. tsx/Node do
// not auto-load .env, so without this every entrypoint (migrate, check, pipeline)
// would ignore the file. process.loadEnvFile (Node 20.6+) does NOT override real
// shell env vars — it only fills in what's missing — which preserves our stated
// precedence: environment variables > config file (.env) > defaults.
// Root is three levels up from libs/config/src/env.ts.
const ROOT_ENV = resolve(dirname(fileURLToPath(import.meta.url)), "../../../.env");
if (existsSync(ROOT_ENV)) {
  process.loadEnvFile(ROOT_ENV);
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().url().optional(),
  LLM_PROVIDER: z.enum(["ollama", "claude", "vertex"]).default("ollama"),
  LLM_MODEL: z.string().default("gemma4:12b"),
  OLLAMA_BASE_URL: z.string().url().default("http://localhost:11434"),
  // Email delivery (Phase 4)
  EMAIL_PROVIDER: z.enum(["console", "resend"]).default("console"),
  EMAIL_FROM: z.string().default("briefing@kclocalgov.news"),
  EMAIL_TO: z.string().default("you@example.com"),
  RESEND_API_KEY: z.string().optional(),
  // Pipeline coverage bound — max meetings summarized per run (M3).
  // Kept low (default 40) because gemma4:12b is a local model and each
  // call takes ~10-30 s. Raise via env var without code changes.
  SUMMARY_LIMIT: z.coerce.number().int().positive().default(40),
  // Ingest publish-window: only fetch Legistar events published/modified within
  // this many days back (plus all upcoming, since they were published recently).
  // Keeps the briefing to current news instead of the oldest-1000 default.
  INGEST_SINCE_DAYS: z.coerce.number().int().positive().default(180),
});

export type Env = Readonly<z.infer<typeof envSchema>>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration:\n${parsed.error.toString()}`,
    );
  }
  return Object.freeze(parsed.data);
}

export const env: Env = loadEnv();
