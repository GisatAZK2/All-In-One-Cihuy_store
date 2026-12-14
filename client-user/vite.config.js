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
  const backendTarget =
    env.VITE_BACKEND_URL ||
    env.VITE_API_URL ||
    env.NEXT_PUBLIC_API_URL ||
    `http://localhost:${env.PORT || 3000}`;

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
    '/share',
    '/uploads',
    '/health',
    '/seller/V1',
    '/seller/products',
    '/seller/ratings',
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
      port: 5173,
      strictPort: false,
      proxy,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
