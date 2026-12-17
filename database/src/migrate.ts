import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Knex } from 'knex';
import { getDatabaseEnv } from './config/env';
import { closeDatabase, getDatabase } from './lib/database';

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
  const db = getDatabase();
  const env = getDatabaseEnv();
  const provider = env.provider === 'supabase' ? 'postgres' : env.provider;
  const files = loadMigrationFiles();

  if (!(await db.schema.hasTable('_migrations'))) {
    await db.schema.createTable('_migrations', (table) => {
      table.increments('id').primary();
      table.string('name', 255).notNullable().unique();
      table.string('checksum', 64).notNullable();
      table.timestamp('executed_at').notNullable().defaultTo(db.fn.now());
    });
  }

  const existingRows = await db('_migrations').select('name', 'checksum').orderBy('name', 'asc');
  const existingMap = new Map<string, string>(existingRows.map((row: { name: string; checksum: string }) => [row.name, row.checksum]));

  const applied: string[] = [];
  const skipped: string[] = [];

  const pending = files.filter((migration) => !existingMap.has(migration.name));

  // The checked-in SQL is the PostgreSQL source of truth. The backend's Knex schema
  // builder carries the same table set for SQLite/MySQL and is idempotent.
  if (pending.length && provider !== 'postgres') {
    const { ensureSchema } = require('../../backend-admin/api/database/schema') as {
      ensureSchema: (connection: Knex) => Promise<void>;
    };
    await ensureSchema(db);
  }

  for (const migration of files) {
    const previousChecksum = existingMap.get(migration.name);
    if (previousChecksum) {
      if (previousChecksum !== migration.checksum) {
        throw new Error(`Checksum mismatch for applied migration "${migration.name}". Add a new migration instead of editing it.`);
      }
      skipped.push(migration.name);
      continue;
    }

    try {
      if (provider === 'postgres') {
        await db.transaction(async (transaction) => {
          await transaction.raw(migration.sql);
          await transaction('_migrations').insert({ name: migration.name, checksum: migration.checksum });
        });
      } else {
        await db('_migrations').insert({ name: migration.name, checksum: migration.checksum });
      }
      applied.push(migration.name);
      console.log(`[migrate] Applied: ${migration.name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Migration "${migration.name}" failed: ${message}`);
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
    .finally(() => closeDatabase());
}

