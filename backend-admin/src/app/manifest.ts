import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cihuy Store Admin & Seller',
    short_name: 'Cihuy',
    description: 'Admin Dashboard & Seller Center Cihuy Store.',
    start_url: '/seller-portal',
    scope: '/',
    display: 'standalone',
    background_color: '#FFFDF7',
    theme_color: '#F47321',
    icons: [
      { src: '/BG-Logo-Aplikasi.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
      { src: '/BG-Logo-Aplikasi.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  };
}

