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
  AlertCircle,
  Sparkles,
  ShoppingBag,
  Clock,
  Heart,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

// Self-contained, responsive SVG grocery illustration for the mint panel
const GroceryVectorIllustration: React.FC<{ className?: string }> = ({ className = "w-full h-full" }) => (
  <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="basketGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      <linearGradient id="leafGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#34d399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      <linearGradient id="milkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </linearGradient>
    </defs>

    {/* Soft background oval shadow */}
    <ellipse cx="160" cy="180" rx="110" ry="14" fill="#047857" fillOpacity="0.12" />

    {/* Milk Carton behind basket */}
    <rect x="75" y="65" width="45" height="85" rx="6" fill="url(#milkGrad)" stroke="#cbd5e1" strokeWidth="2" />
    <path d="M75 65 L97 45 L120 65 Z" fill="#0284c7" />
    <rect x="85" y="85" width="25" height="12" rx="3" fill="#38bdf8" fillOpacity="0.4" />
    <circle cx="97" cy="120" r="10" fill="#0284c7" fillOpacity="0.15" />

    {/* Bread Baguette */}
    <rect x="185" y="35" width="28" height="95" rx="14" transform="rotate(22 185 35)" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
    <line x1="188" y1="58" x2="200" y2="62" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
    <line x1="180" y1="80" x2="192" y2="84" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
    <line x1="172" y1="102" x2="184" y2="106" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />

    {/* Carrot */}
    <path d="M125 50 C125 50 145 90 148 115 C140 115 130 95 125 50 Z" fill="#f97316" />
    <path d="M125 50 L120 30 M125 50 L126 26 M125 50 L134 32" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />

    {/* Fresh Produce: Cabbage / Lettuce */}
    <circle cx="150" cy="85" r="26" fill="url(#leafGrad)" />
    <path d="M135 75 Q150 95 165 75" stroke="#a7f3d0" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M140 92 Q150 102 160 92" stroke="#a7f3d0" strokeWidth="2.5" strokeLinecap="round" fill="none" />

    {/* Fresh Tomato */}
    <circle cx="178" cy="98" r="18" fill="#ef4444" />
    <path d="M178 80 L176 83 L180 83 Z" fill="#15803d" />
    <ellipse cx="174" cy="94" rx="4" ry="2" fill="#fca5a5" fillOpacity="0.6" />

    {/* Wicker Grocery Basket */}
    <path d="M90 105 L230 105 L215 170 C213 175 208 178 202 178 L118 178 C112 178 107 175 105 170 Z" fill="url(#basketGrad)" stroke="#92400e" strokeWidth="2" />
    
    {/* Basket Rim */}
    <rect x="85" y="100" width="150" height="12" rx="6" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />

    {/* Basket Handle */}
    <path d="M100 104 C100 45 220 45 220 104" stroke="#b45309" strokeWidth="5" strokeLinecap="round" fill="none" />
    <path d="M100 104 C100 45 220 45 220 104" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" fill="none" />

    {/* Basket Weave Lines */}
    <path d="M105 125 L215 125 M110 145 L210 145 M115 165 L205 165" stroke="#78350f" strokeWidth="1.5" strokeDasharray="6 4" />
    <path d="M130 112 L125 175 M160 112 L160 178 M190 112 L195 175" stroke="#78350f" strokeWidth="1.5" />
  </svg>
);

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();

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

  // Validation error states
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [forgotMsg, setForgotMsg] = useState(false);

  // Carousel slides for promo panel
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
      desc: 'Setiap gram beras, telur, dan bumbu dapur ditimbang akurat dengan toleransi presisi pasar induk.',
      badge1: '⚖️ Timbangan Pas',
      badge2: '🛡️ Bebas Curang',
    },
    {
      title: 'Simulasi pembayaran aman & instan',
      desc: 'Mendukung simulasi QRIS, COD, dan transfer antar bank untuk kemudahan evaluasi showcase PKL.',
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

  const validate = () => {
    const errors: Record<string, string> = {};
    setGlobalError('');

    if (isRegister) {
      if (!name.trim()) {
        errors.name = 'Nama lengkap wajib diisi.';
      }
      if (!emailOrPhone.trim()) {
        errors.email = 'Alamat email wajib diisi.';
      } else if (!emailOrPhone.includes('@')) {
        errors.email = 'Format email tidak valid (contoh: nama@email.com).';
      }
      if (!phone.trim()) {
        errors.phone = 'Nomor WhatsApp / HP wajib diisi.';
      } else if (phone.length < 9) {
        errors.phone = 'Nomor HP minimal 9 digit.';
      }
      if (!password) {
        errors.password = 'Kata sandi wajib diisi.';
      } else if (password.length < 6) {
        errors.password = 'Kata sandi minimal 6 karakter.';
      }
      if (password !== confirmPassword) {
        errors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
      }
      if (!agreeTerms) {
        errors.terms = 'Anda wajib menyetujui syarat & ketentuan WarungPojok.';
      }
    } else {
      if (!emailOrPhone.trim()) {
        errors.emailOrPhone = 'Email atau Nomor HP wajib diisi.';
      }
      if (!password) {
        errors.password = 'Kata sandi wajib diisi.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg(false);

    if (!validate()) {
      return;
    }

    setLoading(true);
    const destination = (location.state as any)?.from?.pathname || '/';

    try {
      if (isRegister) {
        const res = await register(name, emailOrPhone, phone, password);
        if (res.success) {
          navigate(destination);
        } else {
          setGlobalError(res.message);
        }
      } else {
        const res = await login(emailOrPhone, password);
        if (res.success) {
          navigate(destination);
        } else {
          setGlobalError(res.message);
        }
      }
    } catch (err: any) {
      setGlobalError(err.message || 'Terjadi kendala saat memproses autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (role: 'customer' | 'admin') => {
    setGlobalError('');
    setFieldErrors({});
    setIsRegister(false);

    if (role === 'admin') {
      setEmailOrPhone('admin@warungpojok.test');
      setPassword('');
      setGlobalError('Email admin (admin@warungpojok.test) telah diisikan. Masukkan kata sandi administrator Anda untuk masuk.');
    } else {
      setEmailOrPhone('nadila@warung.test');
      setPassword('');
      setGlobalError('Email pembeli (nadila@warung.test) telah diisikan. Masukkan kata sandi akun Anda untuk masuk.');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-4 sm:py-8 max-w-6xl mx-auto px-3 sm:px-4">
      
      {/* Outer Card with Responsive 2-Column Desktop & Clean Mobile Flow */}
      <div className="w-full bg-white dark:bg-[#141f1c] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch wp-theme-surface">
        
        {/* Left Side: Form Panel */}
        <div className="lg:col-span-7 p-4 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
          
          <div>
            
            {/* 1. Header Bar: Brand Logo on Left, "Lewati" (Skip) Button on Right */}
            <div className="flex items-center justify-between gap-4 mb-4 sm:mb-6">
              <Link to="/" className="flex items-center gap-2 group">
                <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <Store className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-lg tracking-tight text-emerald-900 dark:text-emerald-300">
                  WarungPojok
                </span>
              </Link>

              {/* Lewati (Skip) button: Navigates straight to homepage without logging in */}
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-3 py-1.5 rounded-full text-xs font-bold text-stone-500 hover:text-emerald-700 dark:hover:text-emerald-400 bg-stone-100 hover:bg-emerald-50 dark:bg-stone-800 dark:hover:bg-emerald-950/50 flex items-center gap-1 wp-btn"
              >
                <span>Lewati</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 2. Mobile-Only Mint-Green Promo Banner with Grocery Vector Illustration */}
            <div className="lg:hidden mb-6 rounded-2xl bg-gradient-to-br from-[#dcf0e7] via-[#cce9de] to-[#bce1d3] dark:from-[#1b2f29] dark:via-[#162722] dark:to-[#12201b] border border-emerald-200/70 dark:border-emerald-800/60 p-4 relative overflow-hidden shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 pr-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 dark:bg-stone-800/80 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 shadow-2xs mb-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    {isRegister ? 'Selamat Datang Warga!' : 'Tetangga Favorit'}
                  </span>
                  <h2 className="font-black text-sm text-emerald-950 dark:text-emerald-100 leading-snug">
                    {isRegister ? 'Selamat datang di WarungPojok' : 'Belanja sembako jadi lebih mudah'}
                  </h2>
                  <p className="text-[11px] text-emerald-800/80 dark:text-stone-400 mt-1 line-clamp-2">
                    {slides[activeSlide].desc}
                  </p>
                </div>

                {/* SVG Grocery Illustration Thumbnail */}
                <div className="w-24 h-20 shrink-0">
                  <GroceryVectorIllustration className="w-full h-full object-contain" />
                </div>
              </div>

              {/* Pagination Dots */}
              <div className="flex items-center justify-center gap-1.5 mt-3 pt-2 border-t border-emerald-600/15 dark:border-stone-700/60">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveSlide(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      activeSlide === i ? 'w-5 bg-emerald-800 dark:bg-emerald-400' : 'w-1.5 bg-emerald-400/40'
                    }`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Form Title & Subtitle */}
            <div className="space-y-1 mb-5">
              <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
                {isRegister ? 'Daftar Akun Baru' : 'Masuk ke Akun Anda'}
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {isRegister
                  ? 'Isi data berikut untuk mulai belanja sembako murah & segar'
                  : 'Masukkan kredensial akun untuk melanjutkan pesanan'}
              </p>
            </div>

            {/* Global Error Notice */}
            {globalError && (
              <div className="p-3 mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{globalError}</span>
              </div>
            )}

            {/* Forgot Password Demo Notice */}
            {forgotMsg && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                <span>Showcase PKL: Silakan gunakan tombol Uji Coba Cepat di bawah untuk langsung login tanpa lupa password.</span>
              </div>
            )}

            {/* 3. Form Fields in Exact Order with Inline Red Validation */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              
              {/* REGISTER FIELD 1: Full Name */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Nama Lengkap <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                      }}
                      placeholder="Nama lengkap Anda (cth: Ibu Sri Rahayu)"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none transition-colors ${
                        fieldErrors.name
                          ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20 focus:border-red-600'
                          : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{fieldErrors.name}</span>
                    </p>
                  )}
                </div>
              )}

              {/* LOGIN / REGISTER FIELD: Email or Phone */}
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                  {isRegister ? 'Alamat Email' : 'Email atau Nomor WhatsApp / HP'} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={isRegister ? 'email' : 'text'}
                    value={emailOrPhone}
                    onChange={(e) => {
                      setEmailOrPhone(e.target.value);
                      if (fieldErrors.email || fieldErrors.emailOrPhone) {
                        setFieldErrors((prev) => ({ ...prev, email: '', emailOrPhone: '' }));
                      }
                    }}
                    placeholder={isRegister ? 'nama@email.com' : 'nama@email.com atau 08123456789'}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none transition-colors ${
                      fieldErrors.email || fieldErrors.emailOrPhone
                        ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20 focus:border-red-600'
                        : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900'
                    }`}
                  />
                </div>
                {(fieldErrors.email || fieldErrors.emailOrPhone) && (
                  <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{fieldErrors.email || fieldErrors.emailOrPhone}</span>
                  </p>
                )}
              </div>

              {/* REGISTER FIELD 3: Phone */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Nomor WhatsApp / HP <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      placeholder="0812-3456-7890 (untuk info antar kurir)"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none transition-colors ${
                        fieldErrors.phone
                          ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20 focus:border-red-600'
                          : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900'
                      }`}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{fieldErrors.phone}</span>
                    </p>
                  )}
                </div>
              )}

              {/* PASSWORD FIELD */}
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                  Kata Sandi <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    placeholder="Masukkan kata sandi akun"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none transition-colors ${
                      fieldErrors.password
                        ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20 focus:border-red-600'
                        : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 absolute right-3.5 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{fieldErrors.password}</span>
                  </p>
                )}

                {/* Password Strength Indicator on Register */}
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

              {/* REGISTER FIELD 5: Confirm Password */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Konfirmasi Kata Sandi <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                        }
                      }}
                      placeholder="Ketik ulang kata sandi Anda"
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none transition-colors ${
                        fieldErrors.confirmPassword
                          ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20 focus:border-red-600'
                          : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 absolute right-3.5 top-1/2 -translate-y-1/2"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{fieldErrors.confirmPassword}</span>
                    </p>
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
                    className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
              )}

              {/* Terms Checkbox (Register Mode) */}
              {isRegister && (
                <div className="pt-1">
                  <label className="flex items-start gap-2 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => {
                        setAgreeTerms(e.target.checked);
                        if (fieldErrors.terms) setFieldErrors((prev) => ({ ...prev, terms: '' }));
                      }}
                      className="mt-0.5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>
                      Saya menyetujui Syarat & Ketentuan serta Kebijakan Privasi WarungPojok.
                    </span>
                  </label>
                  {fieldErrors.terms && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{fieldErrors.terms}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Full-width Submit Action Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-50 wp-btn"
              >
                <span>{loading ? 'Memproses...' : isRegister ? 'Daftar Akun Baru' : 'Masuk ke WarungPojok'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Toggle Mode: Login <-> Register */}
            <div className="text-center mt-5 text-xs text-stone-600 dark:text-stone-400">
              {isRegister ? (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(false);
                      setFieldErrors({});
                      setGlobalError('');
                    }}
                    className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline wp-btn"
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
                      setFieldErrors({});
                      setGlobalError('');
                    }}
                    className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline wp-btn"
                  >
                    Daftar akun baru
                  </button>
                </>
              )}
            </div>

            {/* Quick Demo Switcher for PKL Evaluator */}
            <div className="mt-6 pt-4 border-t border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                  Uji Coba Cepat (Evaluator PKL):
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('customer')}
                  className="py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-center wp-btn"
                >
                  🛒 Masuk sbg Pembeli
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin')}
                  className="py-2 px-3 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 font-semibold hover:bg-stone-200 dark:hover:bg-stone-700 text-center wp-btn"
                >
                  🛡️ Masuk sbg Admin
                </button>
              </div>
            </div>

          </div>

          {/* Bottom Security Trust Badge */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500 pt-3 border-t border-stone-100 dark:border-stone-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Showcase PKL: Data akun aman & tersimpan di Firebase</span>
          </div>

        </div>

        {/* Right Side: Desktop-Only Spacious Mint-Green Carousel Panel */}
        <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-b from-[#d6ebe3] to-[#c7e4da] dark:from-[#1b2b26] dark:to-[#14201c] p-8 lg:p-10 flex-col justify-between border-l border-emerald-200/50 dark:border-stone-800">
          
          {/* Top Badges */}
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-xs text-emerald-900 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              Sembako Tetangga
            </span>
            <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-xs text-stone-700 dark:text-stone-300 text-xs font-medium flex items-center gap-1.5 shadow-xs">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              06.00 – 21.00 WIB
            </span>
          </div>

          {/* Center Graphic: Vector Illustration & Badges */}
          <div className="my-6 text-center space-y-6">
            <div className="relative inline-block mx-auto max-w-xs">
              {/* Outer Card with Vector Art */}
              <div className="w-64 h-48 rounded-3xl bg-white/70 dark:bg-stone-800/70 backdrop-blur-md border border-emerald-100 dark:border-stone-700 flex items-center justify-center p-4 shadow-xl">
                <GroceryVectorIllustration className="w-full h-full object-contain" />
              </div>

              {/* Floating Badges */}
              <span className="absolute -top-3 -right-3 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-bold text-xs shadow-md">
                {slides[activeSlide].badge1}
              </span>
              <span className="absolute -bottom-3 -left-3 px-3 py-1 rounded-full bg-white dark:bg-stone-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs shadow-md border border-emerald-100 dark:border-stone-700">
                {slides[activeSlide].badge2}
              </span>
            </div>

            {/* Slide Copy */}
            <div key={activeSlide} className="space-y-2 max-w-sm mx-auto wp-fade-in">
              <h3 className="font-extrabold text-xl text-emerald-950 dark:text-emerald-200 tracking-tight">
                {slides[activeSlide].title}
              </h3>
              <p className="text-xs text-emerald-800/80 dark:text-stone-400 leading-relaxed">
                {slides[activeSlide].desc}
              </p>
            </div>
          </div>

          {/* Bottom Carousel Navigation */}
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
                className="w-8 h-8 rounded-full bg-white/80 dark:bg-stone-800/80 hover:bg-white text-stone-700 dark:text-stone-300 flex items-center justify-center shadow-xs wp-btn"
                aria-label="Previous slide"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1))}
                className="w-8 h-8 rounded-full bg-white/80 dark:bg-stone-800/80 hover:bg-white text-stone-700 dark:text-stone-300 flex items-center justify-center shadow-xs wp-btn"
                aria-label="Next slide"
              >
                ›
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
