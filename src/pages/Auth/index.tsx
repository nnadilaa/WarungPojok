import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  Store, 
  ShieldCheck, 
  Lock, 
  Mail, 
  Phone, 
  User as UserIcon, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  Check, 
  ChevronLeft, 
  ChevronRight,
  AlertCircle,
  Sparkles,
  ShoppingBag,
  Clock,
  Heart
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, quickSwitchUser, isAuthenticated } = useAuth();

  // Mode is 'daftar' if pathname is /daftar or param has mode=daftar
  const isRegisterInitial = location.pathname === '/daftar' || location.search.includes('mode=daftar');
  const [isRegister, setIsRegister] = useState(isRegisterInitial);

  // Form states
  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotMsg, setForgotMsg] = useState(false);

  // Carousel on right side
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = [
    {
      title: 'Belanja sembako jadi lebih mudah',
      desc: 'Pesan sayur, beras, telur segar langsung diantar ke teras rumah tanpa repot antre di pasar.',
      badge1: '✨ Paling Segar',
      badge2: '🚚 15 Menit Sampai',
    },
    {
      title: 'Timbangan digital presisi & jujur',
      desc: 'Setiap gram beras, telur, dan bumbu dapur ditimbang akurat dengan toleransi presisi standar pasar induk.',
      badge1: '⚖️ Timbangan Pas',
      badge2: '🛡️ Bebas Curang',
    },
    {
      title: 'Simulasi pembayaran aman & instan',
      desc: 'Mendukung simulasi QRIS, Bayar di Tempat (COD), dan transfer antar bank untuk kemudahan evaluasi showcase PKL.',
      badge1: '💳 QRIS Simulasi',
      badge2: '📦 Bisa COD',
    },
  ];

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-stone-200' };
    if (pass.length < 6) return { score: 1, label: 'Lemah', color: 'bg-red-500' };
    if (pass.length < 8 || !/\d/.test(pass)) return { score: 2, label: 'Sedang', color: 'bg-amber-500' };
    return { score: 3, label: 'Kuat', color: 'bg-emerald-600' };
  };

  const passStrength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setForgotMsg(false);
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) {
          setErrorMsg('Nama lengkap wajib diisi.');
          setLoading(false);
          return;
        }
        if (!emailOrPhone.trim()) {
          setErrorMsg('Email wajib diisi.');
          setLoading(false);
          return;
        }
        if (!phone.trim()) {
          setErrorMsg('Nomor WhatsApp / HP wajib diisi.');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Kata sandi minimal 6 karakter.');
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setErrorMsg('Konfirmasi kata sandi tidak cocok.');
          setLoading(false);
          return;
        }
        if (!agreeTerms) {
          setErrorMsg('Anda wajib menyetujui syarat & ketentuan WarungPojok.');
          setLoading(false);
          return;
        }

        const res = await register(name, emailOrPhone, phone, password);
        if (res.success) {
          navigate('/');
        } else {
          setErrorMsg(res.message);
        }
      } else {
        if (!emailOrPhone.trim()) {
          setErrorMsg('Email atau Nomor HP wajib diisi.');
          setLoading(false);
          return;
        }
        if (!password) {
          setErrorMsg('Kata sandi wajib diisi.');
          setLoading(false);
          return;
        }

        const res = await login(emailOrPhone, password);
        if (res.success) {
          navigate('/');
        } else {
          setErrorMsg(res.message);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (role: 'customer' | 'admin') => {
    quickSwitchUser(role);
    if (role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-6 sm:py-10 max-w-6xl mx-auto px-4">
      <div className="w-full bg-white dark:bg-[#141f1c] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        
        {/* Left Side: Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-8">
          
          <div>
            {/* Top Bar with Brand & Back Link */}
            <div className="flex items-center justify-between gap-4 mb-8">
              <Link to="/" className="flex items-center gap-2 text-stone-900 dark:text-stone-100 group">
                <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold shadow-xs">
                  <Store className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-lg tracking-tight text-emerald-900 dark:text-emerald-300">
                  WarungPojok
                </span>
              </Link>
              <Link
                to="/"
                className="text-xs font-semibold text-stone-500 hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Kembali ke Toko</span>
              </Link>
            </div>

            {/* Header Titles */}
            <div className="space-y-1.5 mb-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-[11px] font-medium mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Area Sekitar Toko & Sekitarnya
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
                {isRegister ? 'Buat Akun Baru' : 'Selamat datang kembali!'}
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                {isRegister
                  ? 'Bergabung bersama tetangga dan nikmati belanja sembako praktis'
                  : 'Masuk untuk lanjut belanja kebutuhan dapur di WarungPojok'}
              </p>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3.5 mb-5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Forgot Password Demo Notice */}
            {forgotMsg && (
              <div className="p-3.5 mb-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                <span>Mode Showcase PKL: Anda dapat langsung masuk menggunakan akun demo pelanggan atau admin di tombol bawah.</span>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Full Name for Registration */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama lengkap Anda (cth: Ibu Sri Rahayu)"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Email or Phone */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  {isRegister ? 'Alamat Email' : 'Email atau Nomor WhatsApp / HP'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={isRegister ? 'email' : 'text'}
                    value={emailOrPhone}
                    onChange={(e) => setEmailOrPhone(e.target.value)}
                    placeholder={isRegister ? 'contoh@email.com' : 'contoh@email.com atau 08123456789'}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900 transition-colors"
                  />
                </div>
              </div>

              {/* Phone for Registration */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Nomor WhatsApp / HP
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812-3456-7890 (untuk konfirmasi antar)"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi akun"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 absolute right-3.5 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Meter on Register */}
                {isRegister && password && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">Kekuatan Sandi:</span>
                      <span className="font-semibold text-stone-700 dark:text-stone-300">
                        {passStrength.label}
                      </span>
                    </div>
                    <div className="w-full bg-stone-100 dark:bg-stone-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${passStrength.color}`}
                        style={{ width: `${(passStrength.score / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password on Register */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Konfirmasi Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang kata sandi"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 absolute right-3.5 top-1/2 -translate-y-1/2"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <p className="text-[11px] text-red-500 mt-1">Kata sandi tidak cocok</p>
                  )}
                </div>
              )}

              {/* Remember Me & Forgot Password (Login Mode) */}
              {!isRegister && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 text-stone-600 dark:text-stone-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Ingat saya</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotMsg(true)}
                    className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
              )}

              {/* Agree to terms (Register Mode) */}
              {isRegister && (
                <div className="pt-1">
                  <label className="flex items-start gap-2 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>
                      Saya menyetujui Syarat & Ketentuan serta Kebijakan Privasi WarungPojok.
                    </span>
                  </label>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm transition-colors shadow-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
              >
                <span>{loading ? 'Memproses...' : isRegister ? 'Daftar Akun Baru' : 'Masuk'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Social Simulation Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px bg-stone-200 dark:bg-stone-800 flex-1" />
              <span className="text-[11px] text-stone-400 font-medium">atau lanjut dengan</span>
              <div className="h-px bg-stone-200 dark:bg-stone-800 flex-1" />
            </div>

            {/* Simulated Social Buttons */}
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleQuickDemo('customer')}
                className="py-2.5 px-3 rounded-2xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center justify-center gap-2 transition-colors"
                title="Masuk sebagai Akun Demo"
              >
                <span className="text-red-500 font-bold">G</span>
                <span>Google</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('customer')}
                className="py-2.5 px-3 rounded-2xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center justify-center gap-2 transition-colors"
                title="Masuk sebagai Akun Demo"
              >
                <span></span>
                <span>Apple</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('customer')}
                className="py-2.5 px-3 rounded-2xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center justify-center gap-2 transition-colors"
                title="Masuk sebagai Akun Demo"
              >
                <span className="text-blue-600 font-bold">f</span>
                <span>Facebook</span>
              </button>
            </div>

            {/* Toggle Login <-> Register */}
            <div className="text-center mt-6 text-xs text-stone-600 dark:text-stone-400">
              {isRegister ? (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(false);
                      setErrorMsg('');
                    }}
                    className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    Masuk di sini
                  </button>
                </>
              ) : (
                <>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(true);
                      setErrorMsg('');
                    }}
                    className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    Daftar sekarang
                  </button>
                </>
              )}
            </div>

            {/* Quick Demo Switcher for PKL Evaluator */}
            <div className="mt-8 pt-5 border-t border-stone-100 dark:border-stone-800/80">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                  Uji Coba Cepat (Evaluator PKL):
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('customer')}
                  className="py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors text-center"
                >
                  🛒 Masuk sbg Pembeli
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin')}
                  className="py-2 px-3 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 font-semibold hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors text-center"
                >
                  🛡️ Masuk sbg Admin
                </button>
              </div>
            </div>

          </div>

          {/* Bottom Security Trust Badge */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500 pt-4 border-t border-stone-100 dark:border-stone-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Belanja aman & data tetangga terlindungi</span>
          </div>

        </div>

        {/* Right Side: Mint-Green Benefit Carousel Panel matching reference */}
        <div className="lg:col-span-5 bg-gradient-to-b from-[#d6ebe3] to-[#c7e4da] dark:from-[#1b2b26] dark:to-[#14201c] p-8 lg:p-12 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-emerald-200/50 dark:border-stone-800">
          
          {/* Top Badges */}
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-xs text-emerald-900 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              Toko Sembako Tetangga
            </span>
            <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-xs text-stone-700 dark:text-stone-300 text-xs font-medium flex items-center gap-1.5 shadow-xs">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              06.00 – 21.00 WIB
            </span>
          </div>

          {/* Center Graphic */}
          <div className="my-8 text-center space-y-6">
            <div className="relative inline-block mx-auto">
              {/* Outer Glow Circle */}
              <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-white/60 dark:bg-stone-800/60 backdrop-blur-md border border-emerald-100 dark:border-stone-700 flex items-center justify-center p-6 shadow-xl">
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-emerald-700 text-white flex flex-col items-center justify-center shadow-lg relative overflow-hidden group">
                  <ShoppingBag className="w-16 h-16 text-emerald-100" />
                  <span className="text-xs font-bold mt-1 text-emerald-200">WarungPojok</span>
                </div>
              </div>

              {/* Floating Badges matching mockup */}
              <span className="absolute -top-2 -right-2 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-bold text-xs shadow-md animate-bounce">
                {slides[activeSlide].badge1}
              </span>
              <span className="absolute -bottom-2 -left-2 px-3 py-1 rounded-full bg-white dark:bg-stone-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs shadow-md border border-emerald-100 dark:border-stone-700">
                {slides[activeSlide].badge2}
              </span>
            </div>

            {/* Dynamic Carousel Slide Copy */}
            <div className="space-y-2 max-w-sm mx-auto">
              <h3 className="font-extrabold text-xl sm:text-2xl text-emerald-950 dark:text-emerald-200 tracking-tight">
                {slides[activeSlide].title}
              </h3>
              <p className="text-xs sm:text-sm text-emerald-800/80 dark:text-stone-400 leading-relaxed">
                {slides[activeSlide].desc}
              </p>
            </div>
          </div>

          {/* Bottom Carousel Controls */}
          <div className="flex items-center justify-between text-xs pt-4 border-t border-emerald-600/10 dark:border-stone-800">
            <span className="font-mono text-emerald-900 dark:text-emerald-400 font-semibold">
              0{activeSlide + 1} / 0{slides.length}
            </span>

            <div className="flex items-center gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveSlide(i)}
                  className={`h-2 rounded-full transition-all ${
                    activeSlide === i ? 'w-6 bg-emerald-800 dark:bg-emerald-400' : 'w-2 bg-emerald-400/40'
                  }`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1))}
                className="w-8 h-8 rounded-full bg-white/80 dark:bg-stone-800/80 hover:bg-white text-stone-700 dark:text-stone-300 flex items-center justify-center shadow-xs transition-colors"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1))}
                className="w-8 h-8 rounded-full bg-white/80 dark:bg-stone-800/80 hover:bg-white text-stone-700 dark:text-stone-300 flex items-center justify-center shadow-xs transition-colors"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
