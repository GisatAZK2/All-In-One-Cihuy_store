import { Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { GoogleSignInButton } from '@/components/google-auth';
import FormAuth from '../../ui/FormAuth';
import useLogin from '../../hooks/auth/useLogin';

const Login = () => {
  const {
    showPassword,
    setShowPassword,
    formData,
    error,
    setError,
    fieldErrors,
    isLoading,
    isCaptchaValid,
    alertConfig,
    setAlertConfig,
    handleInputChange,
    handleCaptchaChange,
    handleSubmit,
    handleGoogleSuccess,
    handleUserRegisterClick,
  } = useLogin();

  return (
    <FormAuth
      title="Selamat Datang Seller Cihuy"
      subtitle="KELOLA TOKO ONLINE ANDA"
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      isLoading={isLoading}
      isCaptchaValid={isCaptchaValid}
      onCaptchaChange={handleCaptchaChange}
    >
      <div className="mb-6">
        <span className="inline-flex items-center px-2.5 py-0.5 mb-2 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20">
          Otorisasi Mitra Seller
        </span>
        <h2 className="text-2xl font-extrabold text-[#24333C] tracking-tight">MASUK SELLER</h2>
        <p className="text-xs text-[#526470] mt-1">
          Masuk ke dashboard toko untuk kelola katalog, pesanan, dan pembayaran.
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5" htmlFor="email">
            Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="email"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:bg-white focus:border-[#24333C] transition-colors"
              placeholder="Masukkan Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              disabled={isLoading || !isCaptchaValid}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
          </div>
          {fieldErrors.email ? (
            <p id="email-error" className="text-[#C82828] text-xs font-medium mt-1">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5" htmlFor="password">
            Kata Sandi
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="password"
              className="w-full pl-10 pr-10 py-2.5 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:bg-white focus:border-[#24333C] transition-colors"
              placeholder="Masukkan Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              disabled={isLoading || !isCaptchaValid}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#526470] hover:text-[#24333C] cursor-pointer"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading || !isCaptchaValid}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password ? (
            <p id="password-error" className="text-[#C82828] text-xs font-medium mt-1">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#526470] cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#F47321] border-[#DDE5EA] rounded"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
              disabled={isLoading || !isCaptchaValid}
            />
            <span>Tampilkan kata sandi</span>
          </label>
          <Link to="/forgot-password" className="text-xs font-semibold text-[#F47321] hover:underline">
            Lupa password?
          </Link>
        </div>

        <button
          type="submit"
          className="w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          disabled={isLoading || !isCaptchaValid}
          aria-label="Masuk sebagai seller"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sedang Memproses...</span>
            </>
          ) : (
            <span>MASUK SELLER</span>
          )}
        </button>

        <div className="text-center text-xs text-[#526470] pt-1">
          Belum punya akun?{' '}
          <Link to="/register-seller" className="text-[#F47321] hover:underline font-bold">
            Daftar Seller
          </Link>{' '}
          atau{' '}
          <button
            type="button"
            onClick={handleUserRegisterClick}
            className="text-[#24333C] hover:underline font-semibold cursor-pointer"
            aria-label="Daftar sebagai pengguna biasa"
          >
            Daftar Akun Pembeli
          </button>
        </div>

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

        <div className="flex justify-center items-center p-2 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl hover:border-[#24333C] transition-colors">
          <GoogleSignInButton
            onSuccess={handleGoogleSuccess}
            onError={() => {
              setAlertConfig({
                icon: 'error',
                title: 'Login Gagal',
                text: 'Login Google gagal. Coba lagi.',
              });
              setError('Login Google gagal.');
            }}
          />
        </div>
      </form>
    </FormAuth>
  );
};

export default Login;
