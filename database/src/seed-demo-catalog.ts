import { getDatabaseEnv } from './config/env';
import { closeDatabase, getDatabase } from './lib/database';
import { closePgPool, getPgPool } from './lib/postgres';
import { getSupabaseAdmin } from './lib/supabase';
import { demoSellerProductsSeeder } from '../seeds/007_demo_seller_products.seed';

async function seedDemoCatalog() {
  const env = getDatabaseEnv();
  const knex = ['mysql', 'sqlite'].includes(env.provider) ? getDatabase() : null;
  const pool = env.provider === 'postgres' ? getPgPool() : null;
  const supabase = env.provider === 'supabase' ? getSupabaseAdmin() : null;
  if (!knex && !pool && !supabase) throw new Error(`Unsupported demo seed provider: ${env.provider}`);

  const result = await demoSellerProductsSeeder.run({ knex, pool, supabase, env });
  console.log(`[seed] Demo seller catalog ready: ${result.inserted} records written.`);
}

seedDemoCatalog()
  .catch((error) => {
    console.error(`[seed] Demo catalog failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePgPool();
    await closeDatabase();
  });
