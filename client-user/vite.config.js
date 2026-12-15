import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, '..', 'backend-admin');
const envDir = fs.existsSync(path.join(__dirname, '.env')) ? __dirname : backendDir;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, ['VITE_', 'NEXT_PUBLIC_', 'PORT']);
  const backendTarget = env.VITE_BACKEND_URL || 'http://localhost:4000';
  const clientPort = Number(env.VITE_PORT || 3000);

  const apiProxyPrefixes = [
    '/auth',
    '/product',
    '/categories',
    '/search',
    '/clean',
    '/order',
    '/cart',
    '/sticker',
    '/discount',
    '/rating',
    '/paymentuser',
    '/payment',
    '/wilayah',
    '/chats',
    '/messages',
    '/disputes',
    '/growth',
    '/notifications',
    '/share',
    '/uploads',
    '/health',
  ];

  const proxy = Object.fromEntries(
    apiProxyPrefixes.map((prefix) => [
      prefix,
      {
        target: backendTarget,
        changeOrigin: true,
        secure: false,
      },
    ])
  );

  proxy['/seller'] = {
    target: backendTarget,
    changeOrigin: true,
    secure: false,
    bypass(req) {
      const urlPath = (req.url || '').split('?')[0];
      const parts = urlPath.split('/').filter(Boolean);
      const isStorefrontPage =
        parts.length === 3 &&
        parts[0] === 'seller' &&
        parts[1] !== 'V1' &&
        parts[2] !== 'ratings';
      if (isStorefrontPage && req.headers.accept?.includes('text/html')) {
        return '/index.html';
      }
    },
  };

  proxy['/ws-customer'] = {
    target: backendTarget,
    ws: true,
    changeOrigin: true,
    secure: false,
  };
  proxy['/ws-seller'] = {
    target: backendTarget,
    ws: true,
    changeOrigin: true,
    secure: false,
  };
  proxy['/ws-dispute'] = {
    target: backendTarget,
    ws: true,
    changeOrigin: true,
    secure: false,
  };

  return {
    plugins: [react()],
    envDir,
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: clientPort,
      strictPort: false,
      proxy,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
