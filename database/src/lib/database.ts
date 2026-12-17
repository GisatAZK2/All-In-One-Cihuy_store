import fs from 'fs';
import path from 'path';
import knexFactory, { type Knex } from 'knex';
import { getDatabaseEnv } from '../config/env';

let database: Knex | null = null;

export function getDatabase(): Knex {
  if (database) return database;

  const env = getDatabaseEnv();
  const provider = env.provider === 'supabase' ? 'postgres' : env.provider;
  const pool = { min: 0, max: env.dbPoolMax };

  if (provider === 'postgres') {
    if (!env.databaseUrl) {
      throw new Error('DATABASE_URL is required for PostgreSQL migrations.');
    }
    database = knexFactory({
      client: 'pg',
      connection: {
        connectionString: env.databaseUrl,
        ssl: /localhost|127\.0\.0\.1|sslmode=disable/i.test(env.databaseUrl)
          ? false
          : { rejectUnauthorized: false },
      },
      pool,
    });
  } else if (provider === 'mysql') {
    if (!env.databaseUrl) throw new Error('DATABASE_URL is required for MySQL migrations.');
    database = knexFactory({ client: 'mysql2', connection: env.databaseUrl, pool });
  } else {
    const filename = path.resolve(process.cwd(), env.sqliteDatabasePath);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    database = knexFactory({
      client: 'better-sqlite3',
      connection: { filename },
      useNullAsDefault: true,
      pool: {
        min: 1,
        max: 1,
        afterCreate(connection: { pragma: (statement: string) => void }, done: (error: Error | null, connection: unknown) => void) {
          connection.pragma('foreign_keys = ON');
          connection.pragma('journal_mode = WAL');
          done(null, connection);
        },
      },
    });
  }

  return database;
}

export async function closeDatabase(): Promise<void> {
  if (!database) return;
  const current = database;
  database = null;
  await current.destroy();
}
