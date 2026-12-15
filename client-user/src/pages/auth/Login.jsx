import { Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import RequiredPass from '../../Ui/RequiredPass';
import AuthGoogle from './AuthGoogle';
import ReCaptcha from '../../Ui/ReCaptcha';
import ForgotPassword from './ForgotPassword';
import FormAuth from '../../Ui/FormAuth';
import { useLogin } from '../../hooks/Auth/useAuthLogin';

const RECAPTCHA_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY || import.meta.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '';

const Login = () => {
  const {
    formData,
    error,
    setError,
    isLoading,
    setIsLoading,
    showPassword,
    setShowPassword,
    alertConfig,
    setAlertConfig,
    setPasswordStrength,
    setCaptchaToken,
    handleChange,
    handleLogin,
  } = useLogin();

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Selamat Datang"
      subtitle="PUSAT BERBELANJA UMKM LOKAL"
    >
      <div className="mb-6">
        <span className="inline-flex items-center px-2.5 py-0.5 mb-2 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20">
          Akun Pembeli
        </span>
        <h2 className="text-2xl font-extrabold text-[#24333C] tracking-tight">MASUK CIHUY STORE</h2>
        <p className="text-xs text-[#526470] mt-1">
          Masuk untuk berbelanja, klaim voucher promo, dan lacak pengiriman QRIS Anda.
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

      <form className="space-y-4" onSubmit={handleLogin}>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5">
            Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:bg-white focus:border-[#24333C] transition-colors"
              placeholder="Masukkan Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={isLoading}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5">
            Kata Sandi
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className="w-full pl-10 pr-10 py-2.5 bg-[#F8FAFC] border border-[#DDE5EA] rounded-xl text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:bg-white focus:border-[#24333C] transition-colors"
              placeholder="Masukkan Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={isLoading}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#526470] hover:text-[#24333C] cursor-pointer"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {formData.password ? (
          <RequiredPass password={formData.password} onStrengthChange={setPasswordStrength} />
        ) : null}
        <ReCaptcha sitekey={RECAPTCHA_SITE_KEY} onCaptchaChange={setCaptchaToken} />

        <div className="flex items-center justify-between pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#526470] cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#F47321] border-[#DDE5EA] rounded"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
              disabled={isLoading}
            />
            <span>Tampilkan kata sandi</span>
          </label>

          <ForgotPassword
            email={formData.email}
            setError={setError}
            setAlertConfig={setAlertConfig}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
          />
        </div>

        <button
          className="w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-xl text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sedang Memproses...</span>
            </>
          ) : (
            <span>MASUK</span>
          )}
        </button>

        <div className="text-center text-xs text-[#526470] pt-1">
          Belum punya akun?{' '}
          <Link to="/register" className="text-[#F47321] hover:underline font-bold">
            Daftar Akun Baru
          </Link>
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
          <AuthGoogle
            setError={setError}
            setIsLoading={setIsLoading}
            setAlertConfig={setAlertConfig}
            isLoading={isLoading}
          />
        </div>
      </form>
    </FormAuth>
  );
};

export default Login;
