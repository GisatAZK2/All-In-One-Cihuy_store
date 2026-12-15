import { getDatabaseEnv } from './config/env';
import { closePgPool } from './lib/postgres';
import { runMigrations } from './migrate';
import { runSeeders } from './seed';

async function main(): Promise<void> {
  const env = getDatabaseEnv();

  if (env.databaseUrl) {
    console.log('[db:setup] Running SQL migrations against Supabase PostgreSQL...');
    await runMigrations();
  } else {
    console.warn(
      '[db:setup] DATABASE_URL is not set — skipping SQL DDL migrations. Add Supabase PostgreSQL URI to .env to auto-apply schema migrations.'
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
  .finally(() => closePgPool());

