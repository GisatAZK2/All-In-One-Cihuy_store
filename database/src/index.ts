import { getDatabaseEnv } from './config/env';
import { closePgPool } from './lib/postgres';
import { closeDatabase } from './lib/database';
import { runMigrations } from './migrate';
import { runSeeders } from './seed';

async function main(): Promise<void> {
  const env = getDatabaseEnv();

  if (env.databaseUrl || env.provider === 'sqlite') {
    console.log(`[db:setup] Running versioned migrations against ${env.provider}...`);
    await runMigrations();
  } else {
    console.warn(
      '[db:setup] A SQL connection is not configured — skipping migrations. Set DB_PROVIDER and DATABASE_URL (or SQLITE_DATABASE_PATH for SQLite).'
    );
  }

  console.log('[db:setup] Running database seeders...');
  await runSeeders();
  console.log('[db:setup] Database setup finished.');
}

main()
  .catch((error) => {
    console.error(`[db:setup] Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePgPool();
    await closeDatabase();
  });

