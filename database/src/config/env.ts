import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

const packageRoot = path.resolve(__dirname, '..', '..');
const repoRoot = path.resolve(packageRoot, '..');

// Load database/.env first, then backend-admin/.env, then repo root .env.
for (const envPath of [
  path.join(packageRoot, '.env'),
  path.join(repoRoot, 'backend-admin', '.env'),
  path.join(repoRoot, '.env'),
]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

export interface DatabaseEnv {
  databaseUrl: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  dbPoolMax: number;
  seedAdminEmail: string;
  seedAdminUsername: string;
  seedAdminPassword: string;
}

export function getDatabaseEnv(): DatabaseEnv {
  return {
    databaseUrl: (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '').trim(),
    supabaseUrl: (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim(),
    supabaseServiceRoleKey: (
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_KEY ||
      ''
    ).trim(),
    dbPoolMax: Math.max(1, Number(process.env.DB_POOL_MAX || 5)),
    seedAdminEmail: (process.env.SEED_ADMIN_EMAIL || '').trim(),
    seedAdminUsername: (process.env.SEED_ADMIN_USERNAME || 'superadmin').trim(),
    seedAdminPassword: (process.env.SEED_ADMIN_PASSWORD || '').trim(),
  };
}
