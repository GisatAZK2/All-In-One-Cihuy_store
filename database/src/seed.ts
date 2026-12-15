import { getDatabaseEnv } from './config/env';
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
  transport: 'postgres' | 'supabase-rest';
}> {
  const env = getDatabaseEnv();
  const pool = env.databaseUrl ? getPgPool() : null;
  const supabase = getSupabaseAdmin();

  if (!pool && !supabase) {
    throw new Error(
      'Cannot run seeders: set DATABASE_URL (PostgreSQL) or SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in root .env.'
    );
  }

  const transport = pool ? 'postgres' : 'supabase-rest';
  console.log(`[seed] Running ${SEEDERS.length} seeders via ${transport}...`);

  let totalInserted = 0;
  let totalSkipped = 0;

  for (const seeder of SEEDERS) {
    const { inserted, skipped } = await seeder.run({ pool, supabase, env });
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
    .finally(() => closePgPool());
}

