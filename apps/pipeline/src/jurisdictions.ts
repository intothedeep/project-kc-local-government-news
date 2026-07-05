// Purpose: single source of truth for the Legistar pilot jurisdiction set —
// full Jurisdiction records plus their Legistar Web API slugs. Every live
// pipeline stage imports from here, so adding a jurisdiction is a one-line
// change in this file (no edits scattered across ingest/score entrypoints).
// All entries are on the Legistar/Granicus platform (one adapter, both states);
// slugs verified live against webapi.legistar.com/v1/{slug}/events
// (ADR-6, scoping 2026-07-02).

import type { Jurisdiction } from "@kc/types";

export interface PilotJurisdiction {
  /** Legistar Web API slug: webapi.legistar.com/v1/{slug}/events */
  slug: string;
  jurisdiction: Jurisdiction;
}

export const PILOT_JURISDICTIONS: PilotJurisdiction[] = [
  {
    slug: "kansascity",
    jurisdiction: {
      id: "kcmo",
      name: "Kansas City, MO",
      state: "MO",
      baseUrl: "https://kansascity.legistar.com",
      adapterKey: "legistar",
      status: "active",
    },
  },
  {
    slug: "olatheks",
    jurisdiction: {
      id: "olatheks",
      name: "Olathe, KS",
      state: "KS",
      baseUrl: "https://olatheks.legistar.com",
      adapterKey: "legistar",
      status: "active",
    },
  },
  {
    slug: "lsmo",
    jurisdiction: {
      id: "leessummit",
      name: "Lee's Summit, MO",
      state: "MO",
      baseUrl: "https://lsmo.legistar.com",
      adapterKey: "legistar",
      status: "active",
    },
  },
  {
    slug: "jacksonco",
    jurisdiction: {
      id: "jacksonco",
      name: "Jackson County, MO",
      state: "MO",
      baseUrl: "https://jacksonco.legistar.com",
      adapterKey: "legistar",
      status: "active",
    },
  },
];

/** Full Jurisdiction records for idempotent seeding. */
export const SEED_JURISDICTIONS: Jurisdiction[] = PILOT_JURISDICTIONS.map(
  (p) => p.jurisdiction,
);
