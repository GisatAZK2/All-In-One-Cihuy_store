import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getDatabaseEnv } from '../config/env';

let clientInstance: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (clientInstance) return clientInstance;
  const env = getDatabaseEnv();
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return null;
  }

  clientInstance = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return clientInstance;
}

