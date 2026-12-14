export default function manifest() {
  return {
    name: 'Cihuy Store',
    short_name: 'Cihuy',
    description: 'Marketplace Cihuy Store untuk pembeli dan penjual.',
    start_url: '/home?sort=Terdekat',
    scope: '/',
    display: 'standalone',
    background_color: '#FFFDF7',
    theme_color: '#F47321',
    icons: [
      { src: '/BG-Logo-Aplikasi.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
      { src: '/BG-Logo-Aplikasi.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  }
}