require('../../config/load-env.js');
const { ensureSchema } = require('./schema');
const { closeDatabase, getProviderName, isSqlProvider } = require('./provider');

async function main() {
  const provider = getProviderName();
  if (!isSqlProvider()) {
    console.log('DB_PROVIDER=supabase uses managed Supabase schema. Nothing to migrate locally.');
    return;
  }
  await ensureSchema();
  console.log(`Schema ensured for DB_PROVIDER=${provider}.`);
}

main()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
