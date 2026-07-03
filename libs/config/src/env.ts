// Purpose: single boundary that reads process.env, validates it, and exposes
// typed constants. Side effect (env read) is isolated here so the rest of the
// codebase imports frozen config instead of touching process.env.
// Precedence: environment variables > defaults (config-file layer added later).

import { z } from "zod";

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
