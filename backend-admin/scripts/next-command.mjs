import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const packageDir = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(packageDir, '..');

dotenv.config({ path: path.join(repoRoot, '.env'), quiet: true });
// Next's env loader otherwise checks backend-admin/.env as a fallback.
process.env.__NEXT_PROCESSED_ENV = 'true';

const nextArgs = process.argv.slice(2);
if (nextArgs[0] === 'start' && !nextArgs.includes('-p') && !nextArgs.includes('--port')) {
  nextArgs.push('-p', process.env.ADMIN_PORT || '3000');
}

const nextCli = path.join(packageDir, 'node_modules', 'next', 'dist', 'bin', 'next');
const result = spawnSync(process.execPath, [nextCli, ...nextArgs], {
  cwd: packageDir,
  env: process.env,
  stdio: 'inherit',
});

if (result.error) {
  console.error('Unable to run Next.js:', result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
