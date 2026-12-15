import { Link } from 'react-router-dom';
import {
  Award,
  CircleHelp,
  Flame,
  Info,
  Mail,
  Package,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserRound,
} from 'lucide-react';

const menuGroups = [
  {
    title: 'Belanja & Jelajahi',
    items: [
      { label: 'Flash Sale', description: 'Lihat promo yang sedang berlangsung', to: '/flash-sale/active', icon: Flame },
      { label: 'Produk Trending', description: 'Temukan produk yang populer', to: '/Trending', icon: ShoppingBag },
      { label: 'Kategori Produk', description: 'Jelajahi produk berdasarkan kategori', to: '/home#kategori-bar', icon: Package },
      { label: 'Daftar Toko UMKM', description: 'Temukan toko dan penjual lokal', to: '/daftar-toko', icon: Store },
      { label: 'Keranjang Belanja', description: 'Lanjutkan ke produk pilihan Anda', to: '/keranjang', icon: ShoppingCart },
    ],
  },
  {
    title: 'Akun & Bantuan',
    items: [
      {
        label: 'Edit Profil',
        description: 'Perbarui informasi akun Anda',
        icon: UserRound,
      },
      { label: 'Koin Loyalty & Afiliasi', description: 'Kelola poin dan program afiliasi', to: '/loyalty', icon: Award },
      { label: 'Pusat Bantuan', description: 'Temukan jawaban pertanyaan umum', to: '/faq', icon: CircleHelp },
      { label: 'Hubungi Kami', description: 'Sampaikan pertanyaan kepada tim kami', to: '/contact', icon: Mail },
      { label: 'Tentang Cihuy Store', description: 'Kenali marketplace produk lokal', to: '/about', icon: Info },
    ],
  },
];

export default function MenuAkun() {
  const username = localStorage.getItem('username');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const userId = localStorage.getItem('userId');

  return (
    <div className="min-h-[60vh] bg-[#FFFDF7] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-3xl border border-[#DDE5EA] bg-white p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F47321]">Ruang Anda</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#24333C]">Akun &amp; Menu</h1>
          <p className="mt-2 text-sm text-[#526470]">
            {isLoggedIn ? `Halo, ${username || 'Pelanggan'}. Kelola akun dan temukan layanan Cihuy Store.` : 'Masuk untuk mengelola akun, atau jelajahi menu Cihuy Store.'}
          </p>
          {!isLoggedIn && (
            <Link
              to="/login"
              className="mt-4 inline-flex rounded-xl bg-[#24333C] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#344955] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
            >
              Masuk / Daftar
            </Link>
          )}
        </header>

        {menuGroups.map((group) => (
          <section key={group.title} className="rounded-3xl border border-[#DDE5EA] bg-white p-4 sm:p-5">
            <h2 className="mb-3 px-1 text-sm font-extrabold text-[#24333C]">{group.title}</h2>
            <div className="divide-y divide-[#E8EDF0]">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={item.label === 'Edit Profil' ? (userId ? `/edit-profile?id=${userId}` : '/login') : item.to}
                    className="flex min-h-16 items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFEEB3] text-[#24333C]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#24333C]">{item.label}</span>
                      <span className="mt-0.5 block text-xs text-[#647681]">{item.description}</span>
                    </span>
                    <span aria-hidden="true" className="text-lg text-[#8A9AA3]">&rarr;</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
