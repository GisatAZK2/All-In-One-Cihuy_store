import { getDatabaseEnv } from './config/env';
import { closeDatabase, getDatabase } from './lib/database';
import { closePgPool, getPgPool } from './lib/postgres';
import { getSupabaseAdmin } from './lib/supabase';
import { categoriesSeeder } from '../seeds/001_categories.seed';
import { systemFlagsSeeder } from '../seeds/002_system_flags.seed';
import { superadminSeeder } from '../seeds/003_superadmin.seed';
import { stickersSeeder } from '../seeds/004_stickers.seed';
import { commissionRulesSeeder } from '../seeds/005_commission_rules.seed';
import { vouchersSeeder } from '../seeds/006_vouchers.seed';
import type { SeederModule } from '../seeds/types';

export const SEEDERS: SeederModule[] = [
  categoriesSeeder,
  systemFlagsSeeder,
  superadminSeeder,
  stickersSeeder,
  commissionRulesSeeder,
  vouchersSeeder,
];

export async function runSeeders(): Promise<{
  totalInserted: number;
  totalSkipped: number;
  transport: 'postgres' | 'mysql' | 'sqlite' | 'supabase-rest';
}> {
  const env = getDatabaseEnv();
  const sqlUrl = Boolean(env.databaseUrl);
  const pool = sqlUrl && ['postgres', 'supabase'].includes(env.provider) ? getPgPool() : null;
  const knex = ['mysql', 'sqlite'].includes(env.provider) ? getDatabase() : null;
  const supabase = env.provider === 'supabase' && !pool ? getSupabaseAdmin() : null;

  if (!pool && !knex && !supabase) {
    throw new Error(
      'Cannot run seeders: configure DATABASE_URL for PostgreSQL/MySQL, DB_PROVIDER=sqlite, or Supabase REST credentials.'
    );
  }

  const transport = pool ? 'postgres' : knex ? env.provider as 'mysql' | 'sqlite' : 'supabase-rest';
  console.log(`[seed] Running ${SEEDERS.length} seeders via ${transport}...`);

  let totalInserted = 0;
  let totalSkipped = 0;

  for (const seeder of SEEDERS) {
    const { inserted, skipped } = await seeder.run({ pool, knex, supabase, env });
    totalInserted += inserted;
    totalSkipped += skipped;
    console.log(`[seed] ${seeder.name}: inserted=${inserted}, skipped=${skipped}`);
  }

  return { totalInserted, totalSkipped, transport };
}

if (require.main === module) {
  runSeeders()
    .then(({ totalInserted, totalSkipped, transport }) => {
      console.log(
        `[seed] Completed via ${transport}. Total inserted: ${totalInserted}, skipped: ${totalSkipped}.`
      );
    })
    .catch((error) => {
      console.error(`[seed] Error: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await closePgPool();
      await closeDatabase();
    });
}

