import { closeDatabase, getDatabase } from './lib/database';
import { loadMigrationFiles } from './migrate';

export async function checkMigrationStatus(): Promise<void> {
  const db = getDatabase();
  const files = loadMigrationFiles();

  const appliedMap = new Map<string, string>();
  if (await db.schema.hasTable('_migrations')) {
    const rows = await db('_migrations').select('name', 'executed_at').orderBy('name', 'asc');
    for (const row of rows) appliedMap.set(row.name, String(row.executed_at));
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
    .finally(() => closeDatabase());
}

