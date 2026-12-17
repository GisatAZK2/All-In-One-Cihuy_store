import type { Pool } from 'pg';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Knex } from 'knex';
import type { DatabaseEnv } from '../src/config/env';

export interface SeedContext {
  pool: Pool | null;
  knex: Knex | null;
  supabase: SupabaseClient | null;
  env: DatabaseEnv;
}

export interface SeederModule {
  name: string;
  run: (ctx: SeedContext) => Promise<{ inserted: number; skipped: number }>;
}

export function wasInserted(result: unknown): boolean {
  const value = Array.isArray(result) ? result[0] : result;
  if (typeof value === 'number') return value > 0;
  if (value && typeof value === 'object') {
    const outcome = value as { affectedRows?: number; changes?: number; rowCount?: number };
    return Number(outcome.affectedRows ?? outcome.changes ?? outcome.rowCount ?? 0) > 0;
  }
  return false;
}

