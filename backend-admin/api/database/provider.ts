const path = require('path');
const fs = require('fs');
const knexFactory = require('knex');

const SUPPORTED_PROVIDERS = new Set<any>(['supabase', 'postgres', 'postgresql', 'mysql', 'sqlite']);
let knexInstance;

function getProviderName() {
  const provider = (process.env.DB_PROVIDER || 'mysql').trim().toLowerCase();
  if (!SUPPORTED_PROVIDERS.has(provider)) {
    throw new Error(`Unsupported DB_PROVIDER "${provider}". Choose supabase, postgres, mysql, or sqlite.`);
  }
  return provider === 'postgresql' ? 'postgres' : provider;
}

function isSqlProvider() {
  return getProviderName() !== 'supabase';
}

function isDatabaseConfigured() {
  const provider = getProviderName();
  if (provider === 'supabase') {
    return Boolean(
      process.env.SUPABASE_URL &&
        (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY)
    );
  }
  if (provider === 'sqlite') return true;
  if (provider === 'postgres') {
    return Boolean(process.env.DATABASE_URL || (process.env.SUPABASE_DB_HOST && process.env.SUPABASE_DB_PASSWORD));
  }
  return Boolean(process.env.DATABASE_URL);
}

function requireDatabaseUrl(provider) {
  const connection = process.env.DATABASE_URL;
  if (!connection) {
    throw new Error(`DATABASE_URL is required when DB_PROVIDER=${provider}.`);
  }
  return connection;
}

function createKnexConfig(provider) {
  if (provider === 'postgres') {
    const connection = process.env.DATABASE_URL
      ? process.env.DATABASE_URL
      : process.env.SUPABASE_DB_HOST && process.env.SUPABASE_DB_PASSWORD
        ? {
            host: process.env.SUPABASE_DB_HOST,
            port: Number(process.env.SUPABASE_DB_PORT || 5432),
            database: process.env.SUPABASE_DB_NAME || 'postgres',
            user: process.env.SUPABASE_DB_USER || 'postgres',
            password: process.env.SUPABASE_DB_PASSWORD,
            ssl: { rejectUnauthorized: false },
          }
        : requireDatabaseUrl(provider);
    return {
      client: 'pg',
      connection,
      pool: { min: 0, max: Number(process.env.DB_POOL_MAX || 10) },
    };
  }

  if (provider === 'mysql') {
    const connection: { uri: string; ssl?: { rejectUnauthorized: boolean } } = {
      uri: requireDatabaseUrl(provider),
    };
    if (process.env.MYSQL_SSL === 'true') {
      connection.ssl = {
        rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== 'false',
      };
    }
    return {
      client: 'mysql2',
      connection,
      pool: { min: 0, max: Number(process.env.DB_POOL_MAX || 10) },
    };
  }

  if (provider === 'sqlite') {
    const filename = process.env.SQLITE_DATABASE_PATH || './data/cihuy.sqlite';
    const absoluteFilename = path.resolve(/*turbopackIgnore: true*/ process.cwd(), filename);
    fs.mkdirSync(path.dirname(absoluteFilename), { recursive: true });
    return {
      client: 'better-sqlite3',
      connection: { filename: absoluteFilename },
      useNullAsDefault: true,
      pool: {
        min: 1,
        max: 1,
        afterCreate(connection, done) {
          connection.pragma('foreign_keys = ON');
          connection.pragma('journal_mode = WAL');
          done(null, connection);
        },
      },
    };
  }

  throw new Error('The Supabase REST provider does not use Knex.');
}

function getKnex() {
  const provider = getProviderName();
  if (provider === 'supabase') {
    throw new Error('Knex was requested while DB_PROVIDER=supabase.');
  }
  if (!knexInstance) {
    knexInstance = knexFactory(createKnexConfig(provider));
  }
  return knexInstance;
}

async function closeDatabase() {
  if (!knexInstance) return;
  const current = knexInstance;
  knexInstance = undefined;
  await current.destroy();
}

module.exports = {
  closeDatabase,
  createKnexConfig,
  getKnex,
  getProviderName,
  isDatabaseConfigured,
  isSqlProvider,
};
