import type { Pool } from 'pg';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { DatabaseEnv } from '../src/config/env';

export interface SeedContext {
  pool: Pool | null;
  supabase: SupabaseClient | null;
  env: DatabaseEnv;
}

export interface SeederModule {
  name: string;
  run: (ctx: SeedContext) => Promise<{ inserted: number; skipped: number }>;
}

