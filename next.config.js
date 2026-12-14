const nextConfig = {
  images: { unoptimized: true },
  transpilePackages: ['react-router-dom'],
  poweredByHeader: false,
  serverExternalPackages: ['knex', 'pg', 'mysql2', 'better-sqlite3', 'sharp', '@supabase/supabase-js'],
};
module.exports = nextConfig;
