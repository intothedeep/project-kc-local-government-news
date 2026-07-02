// Purpose: thin data-access functions for the jurisdiction table.
// No domain logic, no transactions — callers own transaction boundaries.
// Explicit snake_case → camelCase mapping so domain types stay DB-agnostic.

import type { Jurisdiction, JurisdictionStatus, UsState } from "@kc/types";
import { getClient } from "../client";

interface JurisdictionRow {
  id: string;
  name: string;
  state: string;
  base_url: string;
  adapter_key: string;
  status: string;
}

function rowToJurisdiction(row: JurisdictionRow): Jurisdiction {
  return {
    id: row.id,
    name: row.name,
    state: row.state as UsState,
    baseUrl: row.base_url,
    adapterKey: row.adapter_key,
    status: row.status as JurisdictionStatus,
  };
}

export async function insertJurisdiction(
  j: Jurisdiction,
): Promise<Jurisdiction> {
  const sql = getClient();
  const rows = await sql<JurisdictionRow[]>`
    INSERT INTO jurisdiction (id, name, state, base_url, adapter_key, status)
    VALUES (${j.id}, ${j.name}, ${j.state}, ${j.baseUrl}, ${j.adapterKey}, ${j.status})
    RETURNING *
  `;
  const row = rows[0];
  if (row === undefined) {
    throw new Error("insertJurisdiction: no row returned");
  }
  return rowToJurisdiction(row);
}

export async function getJurisdictionById(
  id: string,
): Promise<Jurisdiction | null> {
  const sql = getClient();
  const rows = await sql<JurisdictionRow[]>`
    SELECT * FROM jurisdiction WHERE id = ${id}
  `;
  const row = rows[0];
  return row !== undefined ? rowToJurisdiction(row) : null;
}

export async function listActiveJurisdictions(): Promise<Jurisdiction[]> {
  const sql = getClient();
  const rows = await sql<JurisdictionRow[]>`
    SELECT * FROM jurisdiction WHERE status = 'active' ORDER BY name
  `;
  return rows.map(rowToJurisdiction);
}
