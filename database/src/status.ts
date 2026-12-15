import { closePgPool, getPgPool } from './lib/postgres';
import { loadMigrationFiles } from './migrate';

export async function checkMigrationStatus(): Promise<void> {
  const pool = getPgPool();
  const files = loadMigrationFiles();

  const tableExistsRes = await pool.query<{ exists: boolean }>(`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = '_migrations'
    ) AS exists;
  `);

  const appliedMap = new Map<string, string>();
  if (tableExistsRes.rows[0]?.exists) {
    const rows = await pool.query<{ name: string; executed_at: string }>(
      'SELECT name, executed_at FROM _migrations ORDER BY name ASC'
    );
    for (const row of rows.rows) {
      appliedMap.set(row.name, row.executed_at);
    }
  }

  console.log('Migration status:');
  for (const file of files) {
    const executedAt = appliedMap.get(file.name);
    const status = executedAt ? `APPLIED (${executedAt})` : 'PENDING';
    console.log(`  - ${file.name}: ${status}`);
  }
}

if (require.main === module) {
  checkMigrationStatus()
    .catch((error) => {
      console.error(`[status] Error: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    })
    .finally(() => closePgPool());
}

