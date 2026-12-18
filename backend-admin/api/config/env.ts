import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

function findRepoRoot(startDir: string): string {
  let currentDir = path.resolve(startDir);
  while (true) {
    if (fs.existsSync(path.join(currentDir, 'backend-admin'))) return currentDir;
    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) return path.resolve(startDir, '..', '..', '..');
    currentDir = parentDir;
  }
}

const repoRoot = findRepoRoot(__dirname);

// Local development reads only the repository-root .env. Platform variables
// are already present in process.env and take precedence.
const rootEnvPath = path.join(repoRoot, '.env');
if (fs.existsSync(rootEnvPath)) {
  const values = dotenv.parse(fs.readFileSync(rootEnvPath));
  for (const [key, value] of Object.entries(values)) {
    if (!process.env[key]) process.env[key] = value;
  }
}

// Prevent Next.js from loading a second package-local .env file.
process.env.__NEXT_PROCESSED_ENV ||= 'true';

// Never allow legacy browser-exposed secrets into the server process.
delete process.env.VITE_WITHDRAW_SECRET;
delete process.env.NEXT_PUBLIC_RAILWAY_API_TOKEN;

function useLegacyValue(target: string, source: string): void {
  if (!process.env[target] && process.env[source]) {
    process.env[target] = process.env[source];
  }
}

useLegacyValue('NEXT_PUBLIC_API_KEY', 'VITE_API_KEY_URL');
useLegacyValue('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'VITE_GOOGLE_CLIENT_ID');
useLegacyValue('NEXT_PUBLIC_RECAPTCHA_SITE_KEY', 'VITE_RECAPTCHA_SITE_KEY');
useLegacyValue('NEXT_PUBLIC_FACEBOOK_URL', 'VITE_FB_URL');
useLegacyValue('NEXT_PUBLIC_INSTAGRAM_URL', 'VITE_IG_URL');
useLegacyValue('NEXT_PUBLIC_TWITTER_URL', 'VITE_TWITTER_URL');
useLegacyValue('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL');
useLegacyValue('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');
useLegacyValue('NEXT_PUBLIC_RAILWAY_SERVICE_ID', 'RAILWAY_SERVICE_ID');

process.env.NEXT_PUBLIC_API_URL ||= '';

export const serverEnv = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: process.env.NODE_ENV !== 'production',
  clientUrl: process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
  enableCrons: process.env.ENABLE_CRONS !== 'false',
};
