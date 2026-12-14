'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { FaEye, FaEyeSlash, FaLock, FaSpinner, FaUser } from 'react-icons/fa';
import { toast } from 'sonner';
import { GoogleSignInButton } from '@/components/google-auth';

const TypingAnimation = ({ text }: { text: string }) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let isMounted = true;

    const typeForward = async () => {
      for (let i = 0; i <= text.length; i++) {
        if (!isMounted) return;
        setDisplayedText(text.slice(0, i));
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    };

    const typeBackward = async () => {
      for (let i = text.length; i >= 0; i--) {
        if (!isMounted) return;
        setDisplayedText(text.slice(0, i));
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    };

    const animate = async () => {
      while (isMounted) {
        await typeForward();
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await typeBackward();
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    };

    animate();

    return () => {
      isMounted = false;
    };
  }, [text]);

  return (
    <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center">
      {displayedText}
      <motion.span
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="inline-block w-1 h-6 bg-gray-800 ml-1 align-middle"
      />
    </h1>
  );
};

export default function AdminLoginPage() {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const buttonVariants: any = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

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
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 flex items-center justify-center p-4 sm:p-6">
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-center gap-8">
        <div className="hidden md:flex flex-col items-center justify-center w-full md:w-1/2">
          <img
            alt="CIHUY Store Logo"
            className="w-64 h-64 mb-6"
            src="/Logo-Aplikasi.svg"
          />
          <TypingAnimation text="Selamat Datang" />
          <p className="text-lg text-gray-600">PANEL ADMINISTRATOR CIHUY STORE</p>
        </div>

        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-6 sm:p-8">
          <div className="md:hidden flex justify-center mb-6">
            <img
              alt="CIHUY Store Logo"
              className="w-32 h-32"
              src="/Logo-Aplikasi.svg"
            />
          </div>

          <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">MASUK ADMIN</h2>

          {error && (
            <motion.p
              role="alert"
              className="text-red-500 text-sm mb-4 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {error}
            </motion.p>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="admin-username"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Username
              </label>
              <div className="relative input-icon">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaUser className="text-gray-400" aria-hidden="true" />
                </div>
                <input
                  id="admin-username"
                  className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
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
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Kata Sandi
              </label>
              <div className="relative input-icon">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaLock className="text-gray-400" aria-hidden="true" />
                </div>
                <input
                  id="admin-password"
                  className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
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
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? (
                    <FaEyeSlash className="text-gray-400" aria-hidden="true" />
                  ) : (
                    <FaEye className="text-gray-400" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <input
                id="admin-show-password"
                type="checkbox"
                className="h-4 w-4 text-yellow-500 focus:ring-yellow-400 border-gray-300 rounded"
                checked={showPassword}
                onChange={() => setShowPassword(!showPassword)}
                disabled={loading}
              />
              <label htmlFor="admin-show-password" className="ml-2 text-sm text-gray-600">
                Tampilkan kata sandi
              </label>
            </div>

            <motion.button
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors duration-300 disabled:opacity-50"
              type="submit"
              variants={buttonVariants}
              whileHover={!loading ? 'hover' : {}}
              whileTap={!loading ? 'tap' : {}}
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <FaSpinner className="mr-2 animate-spin" aria-hidden="true" />
                  Sedang Memproses...
                </span>
              ) : (
                'MASUK'
              )}
            </motion.button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-3 bg-white text-sm text-gray-500">Atau masuk dengan</span>
              </div>
            </div>

            <div
              className={`flex justify-center items-center p-2 bg-white hover:bg-gray-100 rounded-md shadow-sm transition-colors ${
                loading ? 'opacity-50 pointer-events-none' : ''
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
        </div>
      </div>
    </div>
  );
}
