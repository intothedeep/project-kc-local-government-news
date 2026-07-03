// Purpose: unit tests for the Supabase-aware connection option logic.
// Pure — no live DB. Locks the two rules that matter for correctness:
// SSL on Supabase hosts, prepare:false only on the 6543 transaction pooler.

import { describe, expect, it } from "vitest";
import { buildConnectionOptions, classifyConnectionUrl } from "./connection-options";

const SESSION_POOLER = "postgresql://postgres.ref:pw@aws-0-us-east-1.pooler.supabase.com:5432/postgres";
const TXN_POOLER = "postgresql://postgres.ref:pw@aws-0-us-east-1.pooler.supabase.com:6543/postgres";
const DIRECT = "postgresql://postgres:pw@db.ref.supabase.co:5432/postgres";
const LOCAL = "postgresql://user:pw@localhost:5432/kc";

describe("classifyConnectionUrl", () => {
  it("flags Supabase pooler + direct hosts as Supabase", () => {
    expect(classifyConnectionUrl(SESSION_POOLER).isSupabase).toBe(true);
    expect(classifyConnectionUrl(TXN_POOLER).isSupabase).toBe(true);
    expect(classifyConnectionUrl(DIRECT).isSupabase).toBe(true);
  });

  it("does not flag a local/non-Supabase host", () => {
    expect(classifyConnectionUrl(LOCAL).isSupabase).toBe(false);
  });

  it("detects the transaction pooler only on port 6543", () => {
    expect(classifyConnectionUrl(TXN_POOLER).isTransactionPooler).toBe(true);
    expect(classifyConnectionUrl(SESSION_POOLER).isTransactionPooler).toBe(false);
    expect(classifyConnectionUrl(DIRECT).isTransactionPooler).toBe(false);
  });

  it("never throws on an unparseable URL", () => {
    expect(classifyConnectionUrl("not a url")).toEqual({
      isSupabase: false,
      isTransactionPooler: false,
    });
  });
});

describe("buildConnectionOptions", () => {
  it("requires SSL on Supabase, leaves prepare on for session/direct", () => {
    expect(buildConnectionOptions(SESSION_POOLER)).toEqual({ ssl: "require" });
    expect(buildConnectionOptions(DIRECT)).toEqual({ ssl: "require" });
  });

  it("disables prepared statements on the transaction pooler", () => {
    expect(buildConnectionOptions(TXN_POOLER)).toEqual({
      ssl: "require",
      prepare: false,
    });
  });

  it("returns library defaults (no ssl, no prepare) for local Postgres", () => {
    expect(buildConnectionOptions(LOCAL)).toEqual({});
  });
});
