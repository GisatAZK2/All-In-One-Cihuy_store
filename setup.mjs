#!/usr/bin/env node
/**
 * Cihuy Store Platform — Cross-Platform Setup & Runner (Windows / Linux / macOS)
 * Uses only Node.js built-ins (no root node_modules required).
 *
 * Usage:
 *   node setup.mjs            Install dependencies & prepare .env files for all 3 folders
 *   node setup.mjs --dev      Ensure setup, then start backend-admin & client-user together
 *   node setup.mjs --db       Run Supabase/PostgreSQL migrations & seeders (database/)
 *   node setup.mjs --test     Run typecheck & tests across database, backend-admin, client-user
 *   node setup.mjs --build    Run production builds for backend-admin & client-user
 *   node setup.mjs --help     Show this help message
 */

import fs from 'fs';
import path from 'path';
import { spawn, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';

const PACKAGES = [
  { name: 'database', dir: path.join(__dirname, 'database') },
  { name: 'backend-admin', dir: path.join(__dirname, 'backend-admin') },
  { name: 'client-user', dir: path.join(__dirname, 'client-user') },
];

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
};

function log(msg) {
  console.log(`${C.cyan}[setup]${C.reset} ${msg}`);
}

function ok(msg) {
  console.log(`${C.green}[ok]${C.reset} ${msg}`);
}

function warn(msg) {
  console.log(`${C.yellow}[warn]${C.reset} ${msg}`);
}

function fail(msg) {
  console.error(`${C.red}[error]${C.reset} ${msg}`);
  process.exit(1);
}

function checkNodeVersion() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 14)) {
    fail(`Node.js >= 22.14.0 diperlukan (terdeteksi v${process.versions.node}).`);
  }
  ok(`Node.js v${process.versions.node} terdeteksi (${process.platform}).`);
}

function runSync(cmd, args, cwd, label) {
  log(`${label}...`);
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: IS_WIN,
  });
  if (res.status !== 0) {
    fail(`Gagal menjalankan "${cmd} ${args.join(' ')}" di ${path.basename(cwd)} (exit ${res.status ?? 1}).`);
  }
}

function ensureEnvFiles() {
  for (const pkg of PACKAGES) {
    const envPath = path.join(pkg.dir, '.env');
    const examplePath = path.join(pkg.dir, '.env.example');
    if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
      fs.copyFileSync(examplePath, envPath);
      warn(`Membuat ${pkg.name}/.env dari .env.example — silakan lengkapi nilainya.`);
    } else if (fs.existsSync(envPath)) {
      ok(`${pkg.name}/.env sudah ada.`);
    }
  }
}

function installAll(force = false) {
  for (const pkg of PACKAGES) {
    const nmPath = path.join(pkg.dir, 'node_modules');
    if (!force && fs.existsSync(nmPath)) {
      ok(`${pkg.name}/node_modules sudah terpasang (skip, gunakan --force untuk install ulang).`);
      continue;
    }
    runSync(NPM_CMD, ['install'], pkg.dir, `Menginstal dependensi ${pkg.name}`);
    ok(`Dependensi ${pkg.name} selesai diinstal.`);
  }
}

function runTests() {
  runSync(NPM_CMD, ['run', 'typecheck'], path.join(__dirname, 'database'), 'Typecheck database');
  runSync(NPM_CMD, ['run', 'test'], path.join(__dirname, 'database'), 'Test database');
  runSync(NPM_CMD, ['run', 'typecheck'], path.join(__dirname, 'backend-admin'), 'Typecheck backend-admin');
  runSync(NPM_CMD, ['run', 'test'], path.join(__dirname, 'backend-admin'), 'Test backend-admin');
  runSync(NPM_CMD, ['run', 'test'], path.join(__dirname, 'client-user'), 'Test client-user');
  ok('Semua typecheck & test lolos!');
}

function runBuilds() {
  runSync(NPM_CMD, ['run', 'build'], path.join(__dirname, 'backend-admin'), 'Build backend-admin');
  runSync(NPM_CMD, ['run', 'build'], path.join(__dirname, 'client-user'), 'Build client-user');
  ok('Production build backend-admin & client-user selesai!');
}

function runDbSetup() {
  runSync(NPM_CMD, ['run', 'setup'], path.join(__dirname, 'database'), 'Menjalankan migrasi & seeder database ke Supabase');
  ok('Migrasi & seeder database selesai!');
}

function readEnvPort(filePath, key, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith(`${key}=`)) {
      const val = trimmed.slice(key.length + 1).trim();
      if (val) return val;
    }
  }
  return fallback;
}

function printServiceUrls() {
  const backendPort = readEnvPort(path.join(__dirname, 'backend-admin', '.env'), 'PORT', '4000');
  const clientPort = readEnvPort(path.join(__dirname, 'client-user', '.env'), 'VITE_PORT', '3000');
  const base = `http://localhost:${backendPort}`;

  console.log('');
  console.log(`${C.bold}============================================================${C.reset}`);
  console.log(`${C.bold}  Cihuy Store Platform — URLs${C.reset}`);
  console.log(`------------------------------------------------------------`);
  console.log(`  ${C.cyan}Backend API${C.reset}   : ${base}/health`);
  console.log(`  ${C.cyan}Admin Login${C.reset}   : ${base}/admin-login`);
  console.log(`  ${C.cyan}Admin Panel${C.reset}   : ${base}/dashboard`);
  console.log(`  ${C.cyan}Seller Portal${C.reset} : ${base}/seller-portal`);
  console.log(`  ${C.cyan}Client User${C.reset}   : http://localhost:${clientPort}/`);
  console.log(`${C.bold}============================================================${C.reset}`);
  console.log('');
}

function startDevServers() {
  ensureEnvFiles();
  installAll(false);

  printServiceUrls();
  log('Menjalankan backend-admin & client-user... Tekan Ctrl+C untuk menghentikan kedua server.');

  const children = [
    spawn(NPM_CMD, ['run', 'dev'], {
      cwd: path.join(__dirname, 'backend-admin'),
      stdio: 'inherit',
      shell: IS_WIN,
    }),
    spawn(NPM_CMD, ['run', 'dev'], {
      cwd: path.join(__dirname, 'client-user'),
      stdio: 'inherit',
      shell: IS_WIN,
    }),
  ];

  const shutdown = () => {
    for (const child of children) {
      if (!child.killed) {
        child.kill('SIGINT');
      }
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  for (const child of children) {
    child.on('exit', (code) => {
      if (code && code !== 0) {
        warn(`Salah satu server berhenti dengan kode ${code}.`);
      }
    });
  }
}

function printHelp() {
  console.log(`
${C.bold}Cihuy Store Platform — Cross-Platform Setup & Runner${C.reset}

Cara pakai (Windows / Linux / macOS):
  ${C.cyan}node setup.mjs${C.reset}              Setup .env & install dependencies di semua folder
  ${C.cyan}node setup.mjs --force${C.reset}      Install ulang dependencies di semua folder
  ${C.cyan}node setup.mjs --dev${C.reset}        Jalankan client-user (3000) & backend-admin (4000)
  ${C.cyan}node setup.mjs --db${C.reset}         Jalankan migrasi SQL & seeder ke Supabase
  ${C.cyan}node setup.mjs --test${C.reset}       Jalankan typecheck & semua test
  ${C.cyan}node setup.mjs --build${C.reset}      Jalankan production build
  ${C.cyan}node setup.mjs --help${C.reset}       Tampilkan bantuan ini

Shortcut OS:
  Windows     : ${C.yellow}setup.bat${C.reset} (atau ${C.yellow}setup.bat --dev${C.reset})
  Linux/macOS : ${C.yellow}./setup.sh${C.reset} (atau ${C.yellow}./setup.sh --dev${C.reset})
`);
}

// === Entrypoint ===
const args = new Set(process.argv.slice(2));

if (args.has('--help') || args.has('-h')) {
  printHelp();
  process.exit(0);
}

checkNodeVersion();

if (args.has('--dev')) {
  startDevServers();
} else if (args.has('--db')) {
  ensureEnvFiles();
  installAll(false);
  runDbSetup();
} else if (args.has('--test')) {
  installAll(false);
  runTests();
} else if (args.has('--build')) {
  installAll(false);
  runBuilds();
} else {
  ensureEnvFiles();
  installAll(args.has('--force'));
  printServiceUrls();
  ok('Setup selesai! Langkah selanjutnya:');
  console.log(`  1. Lengkapi kredensial di ${C.yellow}backend-admin/.env${C.reset}, ${C.yellow}client-user/.env${C.reset}, dan ${C.yellow}database/.env${C.reset}`);
  console.log(`  2. Jalankan migrasi & seeder : ${C.cyan}node setup.mjs --db${C.reset}`);
  console.log(`  3. Jalankan semua server dev : ${C.cyan}node setup.mjs --dev${C.reset}`);
}

