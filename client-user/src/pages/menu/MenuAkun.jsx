import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  CircleHelp,
  Info,
  Mail,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import Swal from 'sweetalert2';
import { deleteUser } from '../../api/AuthGet';

const menuGroups = [
  {
    title: 'Akun & Bantuan',
    items: [
      {
        label: 'Edit Profil',
        description: 'Perbarui informasi akun Anda',
        icon: UserRound,
      },
      {
        label: 'Pesanan',
        description: 'Lihat status dan riwayat pesanan Anda',
        to: '/StatusPesanan',
        iconSrc: '/assets/ic-menu/Ic-Dikemas.gif',
        requiresLogin: true,
        mobileOnly: true,
      },
      { label: 'Koin Loyalty & Afiliasi', description: 'Kelola poin dan program afiliasi', to: '/loyalty', icon: Award },
      { label: 'Pusat Bantuan', description: 'Temukan jawaban pertanyaan umum', to: '/faq', icon: CircleHelp },
      { label: 'Hubungi Kami', description: 'Sampaikan pertanyaan kepada tim kami', to: '/contact', icon: Mail },
      { label: 'Tentang Cihuy Store', description: 'Kenali marketplace produk lokal', to: '/about', icon: Info },
      {
        label: 'Hapus Akun',
        description: 'Hapus akun dan data terkait secara permanen',
        icon: Trash2,
        action: 'delete-account',
        requiresLogin: true,
        mobileOnly: true,
      },
    ],
  },
];

export default function MenuAkun() {
  const navigate = useNavigate();
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const username = localStorage.getItem('username');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const userId = localStorage.getItem('userId');

  const handleDeleteAccount = async () => {
    if (!userId) {
      navigate('/login');
      return;
    }

    const confirmation = await Swal.fire({
      icon: 'warning',
      title: 'Hapus akun?',
      text: 'Akun dan data terkait akan dihapus secara permanen.',
      showCancelButton: true,
      confirmButtonText: 'Hapus Akun',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#C82828',
    });
    if (!confirmation.isConfirmed) return;

    setIsDeletingAccount(true);
    try {
      await deleteUser(userId);
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('userId');
      localStorage.removeItem('buyer_token');
      if (!localStorage.getItem('seller_token')) localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('avatar');
      localStorage.removeItem('isSeller');
      localStorage.removeItem('isGoogleOtp');
      window.dispatchEvent(new Event('buyer-auth-change'));
      document.cookie = 'buyer_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = 'user_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      fetch('/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});

      await Swal.fire({
        icon: 'success',
        title: 'Akun dihapus',
        text: 'Akun Anda telah berhasil dihapus.',
        confirmButtonText: 'OK',
      });
      navigate('/login');
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Gagal menghapus akun',
        text: error?.error || 'Silakan coba lagi.',
        confirmButtonText: 'OK',
      });
    } finally {
      setIsDeletingAccount(false);
    }
  };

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
              {group.items.filter((item) => !item.requiresLogin || isLoggedIn).map((item) => {
                const Icon = item.icon;
                const rowClassName = `flex min-h-16 items-center gap-3 rounded-xl px-2 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321] ${
                  item.mobileOnly ? 'lg:hidden ' : ''
                }${item.action === 'delete-account' ? 'bg-white text-[#C82828] hover:bg-[#FEF2F2]' : 'hover:bg-[#FFFDF7]'}`;
                const iconClassName = `flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  item.action === 'delete-account' ? 'bg-[#FEF2F2] text-[#C82828]' : 'bg-[#FFEEB3] text-[#24333C]'
                }`;

                if (item.action === 'delete-account') {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={handleDeleteAccount}
                      disabled={isDeletingAccount}
                      aria-busy={isDeletingAccount}
                      className={`${rowClassName} w-full text-left disabled:cursor-wait disabled:opacity-60`}
                    >
                      <span className={iconClassName}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold">{isDeletingAccount ? 'Menghapus akun…' : item.label}</span>
                        <span className="mt-0.5 block text-xs text-[#647681]">{item.description}</span>
                      </span>
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    to={item.label === 'Edit Profil' ? (userId ? `/edit-profile?id=${userId}` : '/login') : item.to}
                    className={rowClassName}
                  >
                    <span className={iconClassName}>
                      {item.iconSrc ? (
                        <img src={item.iconSrc} alt="" aria-hidden="true" className="h-6 w-6 object-contain" />
                      ) : (
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      )}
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
