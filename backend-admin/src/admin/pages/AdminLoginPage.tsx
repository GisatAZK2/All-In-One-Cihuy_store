'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import { toast } from 'sonner';
import { GoogleSignInButton } from '@/components/google-auth';
import { AuthSplitShell } from '@/components/ui/auth-split-shell';

export default function AdminLoginPage() {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('admin_token', data.token);
        toast.success('Login berhasil!');
        router.push('/dashboard');
      } else {
        const message = data.error || 'Username atau kata sandi salah.';
        setError(message);
        toast.error(message);
      }
    } catch {
      const message = 'Terjadi gangguan jaringan. Silakan coba lagi.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleGoogleLogin = async (credentialResponse: any) => {
    const credential = credentialResponse?.credential;
    if (!credential) {
      const message = 'Google login gagal. Silakan coba lagi.';
      setError(message);
      toast.error(message);
      return;
    }

    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem('admin_token', data.token);
        toast.success(`Login berhasil sebagai ${data.user?.role || 'admin'}!`);
        router.push('/dashboard');
      } else {
        const message = data.error || 'Akun Google tidak memiliki akses Admin.';
        setError(message);
        toast.error(message);
      }
    } catch {
      const message = 'Terjadi gangguan jaringan saat login Google.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      roleBadge="ADMIN CONSOLE"
      title="Selamat Datang"
      subtitle="PANEL ADMINISTRATOR CIHUY STORE"
      highlights={[
        'Kelola kurasi seller UMKM, verifikasi KYC, dan status toko secara terpusat',
        'Atur kategori produk, event promo global, voucher platform, dan laporan',
        'Pantau live chat CS serta audit log operasional dengan kontrol penuh',
      ]}
      headerRight={
        <a
          href="/seller-portal/login"
          className="px-3 py-1.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] text-[#24333C] transition-colors"
        >
          Masuk sebagai Seller →
        </a>
      }
    >
      <div className="mb-6">
        <span className="inline-flex items-center px-2.5 py-0.5 mb-2 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20">
          Otorisasi Administrator
        </span>
        <h2 className="text-2xl font-extrabold text-[#24333C] tracking-tight">MASUK ADMIN</h2>
        <p className="text-xs text-[#526470] mt-1">
          Gunakan kredensial administrator resmi atau akun Google terdaftar.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-5 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#C82828] text-xs font-semibold"
        >
          {error}
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="admin-username"
            className="block text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5"
          >
            Username
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="admin-username"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:bg-white focus:border-[#24333C] transition-colors"
              placeholder="Masukkan Username"
              type="text"
              name="username"
              autoComplete="username"
              value={formData.username}
              onChange={handleInputChange}
              required
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="admin-password"
              className="w-full pl-10 pr-10 py-2.5 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:bg-white focus:border-[#24333C] transition-colors"
              placeholder="Masukkan Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              value={formData.password}
              onChange={handleInputChange}
              required
              disabled={loading}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#526470] hover:text-[#24333C] cursor-pointer"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#526470] cursor-pointer">
            <input
              id="admin-show-password"
              type="checkbox"
              className="h-4 w-4 accent-[#F47321] border-[#DDE5EA] rounded"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
              disabled={loading}
            />
            <span>Tampilkan kata sandi</span>
          </label>
          <span className="text-xs font-semibold text-[#526470]">Sesi JWT Admin</span>
        </div>

        <button
          className="w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          type="submit"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sedang Memproses...</span>
            </>
          ) : (
            <span>MASUK ADMIN</span>
          )}
        </button>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#DDE5EA]" />
          </div>
          <div className="relative flex justify-center">
            <span className="px-3 bg-white text-xs font-semibold text-[#526470]">
              Atau masuk dengan
            </span>
          </div>
        </div>

        <div
          className={`flex justify-center items-center p-2 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl transition-colors ${
            loading ? 'opacity-50 pointer-events-none' : 'hover:border-[#24333C]'
          }`}
        >
          <GoogleSignInButton
            onSuccess={handleGoogleLogin}
            onError={() => {
              const message = 'Google login gagal. Silakan coba lagi.';
              setError(message);
              toast.error(message);
            }}
            theme="outline"
            size="large"
            text="signin_with"
            shape="rectangular"
            logo_alignment="left"
          />
        </div>
      </form>
    </AuthSplitShell>
  );
}
