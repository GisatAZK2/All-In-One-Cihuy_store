import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { closePgPool, getPgPool } from './lib/postgres';

export const MIGRATIONS_DIR = path.resolve(__dirname, '..', 'migrations');

export interface MigrationFile {
  name: string;
  filePath: string;
  sql: string;
  checksum: string;
}

export function loadMigrationFiles(): MigrationFile[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    return [];
  }

  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const filePath = path.join(MIGRATIONS_DIR, name);
      const sql = fs.readFileSync(filePath, 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');
      return { name, filePath, sql, checksum };
    });
}

export async function runMigrations(): Promise<{ applied: string[]; skipped: string[] }> {
  const pool = getPgPool();
  const files = loadMigrationFiles();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      checksum VARCHAR(64) NOT NULL,
      executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const existingResult = await pool.query<{ name: string; checksum: string }>(
    'SELECT name, checksum FROM _migrations ORDER BY name ASC'
  );
  const existingMap = new Map(existingResult.rows.map((row) => [row.name, row.checksum]));

  const applied: string[] = [];
  const skipped: string[] = [];

  for (const migration of files) {
    const previousChecksum = existingMap.get(migration.name);
    if (previousChecksum) {
      if (previousChecksum !== migration.checksum) {
        console.warn(
          `[migrate] Warning: checksum changed for already-applied migration "${migration.name}". Skipping.`
        );
      }
      skipped.push(migration.name);
      continue;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(migration.sql);
      await client.query('INSERT INTO _migrations (name, checksum) VALUES ($1, $2)', [
        migration.name,
        migration.checksum,
      ]);
      await client.query('COMMIT');
      applied.push(migration.name);
      console.log(`[migrate] Applied: ${migration.name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Migration "${migration.name}" failed: ${message}`);
    } finally {
      client.release();
    }
  }

  return { applied, skipped };
}

if (require.main === module) {
  runMigrations()
    .then(({ applied, skipped }) => {
      console.log(
        `[migrate] Completed. Applied: ${applied.length}, Already applied: ${skipped.length}.`
      );
    })
    .catch((error) => {
      console.error(`[migrate] Error: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    })
    .finally(() => closePgPool());
}

