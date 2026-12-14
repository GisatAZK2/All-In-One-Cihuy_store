import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');

test('client-user contains all storefront API modules without legacy Next.js process.env calls', () => {
  const apiDir = path.join(clientRoot, 'src', 'api');
  const files = fs.readdirSync(apiDir).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 10, 'Expected at least 10 storefront API client modules');

  for (const file of files) {
    const content = fs.readFileSync(path.join(apiDir, file), 'utf8');
    assert.ok(
      !content.includes('process.env.NEXT_PUBLIC_'),
      `${file} should use Vite import.meta.env instead of process.env.NEXT_PUBLIC_`
    );
  }
});

test('client-user vite.config.js proxies REST and WebSocket endpoints to backend-admin', () => {
  const viteConfig = fs.readFileSync(path.join(clientRoot, 'vite.config.js'), 'utf8');
  for (const route of ['/auth', '/product', '/categories', '/order', '/cart', '/chats', '/ws-customer']) {
    assert.ok(viteConfig.includes(`'${route}'`), `Missing Vite proxy route: ${route}`);
  }
});

test('client-user preserves Cihuy Store design tokens in index.css', () => {
  const css = fs.readFileSync(path.join(clientRoot, 'src', 'index.css'), 'utf8');
  for (const token of ['#FFEEB3', '#B4D7CD', '#8EA8C3', '#F47321', '#24333C', '#FFFDF7']) {
    assert.ok(css.includes(token), `Missing design token ${token} in client-user/src/index.css`);
  }
});

