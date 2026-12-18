import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.join(rootDir, 'backend-admin');
const apiPort = process.env.API_PORT || '4000';
const adminPort = process.env.ADMIN_PORT || '3000';
const clientPort = process.env.CLIENT_PORT || '5173';

// Load the one root .env before starting either process and keep Next from
// loading a second package-local .env file.
await import(pathToFileURL(path.join(appDir, 'dist/api/config/env.js')));

const children = [
  spawn(process.execPath, ['dist/api/backend-server.js'], {
    cwd: appDir,
    env: { ...process.env, PORT: apiPort, CLIENT_PORT: clientPort },
    stdio: 'inherit',
  }),
  spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', adminPort], {
    cwd: appDir,
    env: { ...process.env, PORT: adminPort },
    stdio: 'inherit',
  }),
];

let stopping = false;
let closedChildren = 0;
let shutdownTimer;

function stopChildren(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
  }
  shutdownTimer = setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
  }, 10_000);
  shutdownTimer.unref();
}

for (const [index, child] of children.entries()) {
  const name = index === 0 ? 'backend' : 'admin';
  child.on('error', (error) => {
    console.error(`Unable to start ${name}:`, error.message);
    stopChildren(1);
  });
  child.on('close', (code, signal) => {
    closedChildren += 1;
    if (!stopping) {
      console.error(`${name} exited (code ${code ?? 'null'}, signal ${signal ?? 'none'}).`);
      stopChildren(code ?? 1);
    }
    if (closedChildren === children.length) {
      clearTimeout(shutdownTimer);
    }
  });
}

process.once('SIGINT', () => stopChildren(0));
process.once('SIGTERM', () => stopChildren(0));

console.log(`Cihuy container started: API and storefront on ${apiPort}/${clientPort}, Admin on ${adminPort}.`);
