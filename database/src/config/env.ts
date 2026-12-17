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
    const values = dotenv.parse(fs.readFileSync(envPath));
    for (const [key, value] of Object.entries(values)) {
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

export interface DatabaseEnv {
  provider: 'postgres' | 'mysql' | 'sqlite' | 'supabase';
  databaseUrl: string;
  sqliteDatabasePath: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  dbPoolMax: number;
  seedAdminEmail: string;
  seedAdminUsername: string;
  seedAdminPassword: string;
}

export function getDatabaseEnv(): DatabaseEnv {
  const configuredProvider = (process.env.DB_PROVIDER || 'mysql').trim().toLowerCase();
  const provider = configuredProvider === 'postgresql' ? 'postgres' : configuredProvider;
  if (!['postgres', 'mysql', 'sqlite', 'supabase'].includes(provider)) {
    throw new Error(`Unsupported DB_PROVIDER "${configuredProvider}". Choose postgres, mysql, sqlite, or supabase.`);
  }

  return {
    provider: provider as DatabaseEnv['provider'],
    databaseUrl: (
      provider === 'mysql'
        ? process.env.DATABASE_URL || ''
        : process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || ''
    ).trim(),
    sqliteDatabasePath: (process.env.SQLITE_DATABASE_PATH || './data/cihuy.sqlite').trim(),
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
