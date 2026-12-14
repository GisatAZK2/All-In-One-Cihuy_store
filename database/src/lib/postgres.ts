import { Pool, type PoolConfig } from 'pg';
import { getDatabaseEnv } from '../config/env';

let poolInstance: Pool | null = null;

function shouldUseSsl(connectionString: string): boolean {
  const lower = connectionString.toLowerCase();
  if (lower.includes('sslmode=disable')) return false;
  if (lower.includes('localhost') || lower.includes('127.0.0.1')) return false;
  return true;
}

export function getPgPool(): Pool {
  if (poolInstance) return poolInstance;
  const env = getDatabaseEnv();
  if (!env.databaseUrl) {
    throw new Error(
      'DATABASE_URL is empty. Add your Supabase PostgreSQL connection string (Settings -> Database -> Connection string -> URI) to root .env.'
    );
  }

  const config: PoolConfig = {
    connectionString: env.databaseUrl,
    max: env.dbPoolMax,
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 30_000,
  };

  if (shouldUseSsl(env.databaseUrl)) {
    config.ssl = { rejectUnauthorized: false };
  }

  poolInstance = new Pool(config);
  return poolInstance;
}

export async function closePgPool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}

