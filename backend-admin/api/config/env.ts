import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

const twoUp = path.resolve(__dirname, '..', '..');
const packageRoot = fs.existsSync(path.join(twoUp, 'package.json'))
  ? twoUp
  : path.resolve(__dirname, '..', '..', '..');
const repoRoot = path.resolve(packageRoot, '..');

// Load local backend-admin/.env first, fallback to repo root .env if present.
for (const envPath of [path.join(packageRoot, '.env'), path.join(repoRoot, '.env')]) {
  if (fs.existsSync(envPath)) {
    const values = dotenv.parse(fs.readFileSync(envPath));
    for (const [key, value] of Object.entries(values)) {
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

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
