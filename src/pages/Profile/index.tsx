import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, 
  Mail, 
  Phone, 
  Lock, 
  ShieldCheck, 
  ChevronRight, 
  Save, 
  Check, 
  Calendar,
  Package,
  MapPin,
  Camera
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { storeService } from '../../services/storeService';
import { addressService } from '../../services/addressService';
import { AccountSidebar } from '../../components/account/AccountSidebar';

export const ProfilePage: React.FC = () => {
  const { currentUser, updateUserProfile } = useAuth();
  const toast = useToast();
  const allOrders = storeService.getOrders();
  const userId = currentUser?.uid || 'usr-customer-nadila';
  const addressCount = addressService.getAddresses(userId).length;

  const [name, setName] = useState(currentUser?.name || 'Nadila Safitri');
  const [email] = useState(currentUser?.email || 'nadila.safitri@gmail.com');
  const [phone, setPhone] = useState(currentUser?.phone || '0812-3456-7890');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Nama lengkap tidak boleh kosong.');
      return;
    }

    if (password && password.length < 6) {
      toast.error('Kata sandi baru minimal 6 karakter.');
      return;
    }

    if (password && password !== confirmPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsSaving(true);

    try {
      if (updateUserProfile) {
        await updateUserProfile({
          name: name.trim(),
          phone: phone.trim(),
        });
      }
      setIsSaving(false);
      toast.success('Profil berhasil diperbarui!');
      setPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setIsSaving(false);
      toast.error(err.message || 'Gagal menyimpan profil.');
    }
  };

  const handleUpdateAvatar = () => {
    toast.success('Foto profil berhasil diperbarui!');
  };

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="text-stone-500 dark:text-stone-400">Akun Saya</span>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Profil Saya
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Profil Saya
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Kelola informasi pribadi, kontak WhatsApp, dan keamanan akun WarungPojok Anda.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold self-start sm:self-auto shadow-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Data Pelanggan Terlindungi</span>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Account Sidebar */}
        <div className="lg:col-span-4">
          <AccountSidebar orderCount={allOrders.length} />
        </div>

        {/* Right Column: Profile Edit Form */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Account Overview Metric Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs text-center space-y-1">
              <Package className="w-5 h-5 text-emerald-700 mx-auto" />
              <p className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                {allOrders.length} Pesanan
              </p>
              <p className="text-[10px] text-stone-400">Total Transaksi Sembako</p>
            </div>

            <Link 
              to="/akun/alamat"
              className="p-4 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs text-center space-y-1 hover:border-emerald-500 transition-colors block"
            >
              <MapPin className="w-5 h-5 text-blue-600 mx-auto" />
              <p className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                {addressCount} Alamat
              </p>
              <p className="text-[10px] text-stone-400">Tersimpan untuk Delivery</p>
            </Link>

            <div className="p-4 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs text-center space-y-1">
              <Calendar className="w-5 h-5 text-amber-600 mx-auto" />
              <p className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                Okt 2026
              </p>
              <p className="text-[10px] text-stone-400">Bergabung Sejak</p>
            </div>
          </div>

          {/* Form Card */}
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-6">
            
            <div className="border-b border-stone-100 dark:border-stone-800 pb-4 flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                  Informasi Data Pribadi
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Pastikan nama dan nomor WhatsApp aktif agar kurir warung dapat menghubungi saat pengantaran.
                </p>
              </div>

              <button
                type="button"
                onClick={handleUpdateAvatar}
                className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5 transition-colors"
                title="Ganti Foto Profil"
              >
                <Camera className="w-3.5 h-3.5 text-stone-500" />
                <span className="hidden sm:inline">Ubah Foto</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              
              {/* Full Name */}
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Nama Lengkap *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Nama Lengkap"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                  />
                </div>
              </div>

              {/* Phone / WhatsApp */}
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Nomor WhatsApp / HP *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    placeholder="0812-3456-7890"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                  />
                </div>
              </div>

              {/* Email (Read only demo) */}
              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Alamat Email (Akun Login)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800/40 border border-stone-200 dark:border-stone-700 text-stone-500 cursor-not-allowed"
                  />
                </div>
                <p className="text-[11px] text-stone-400 mt-1">
                  Email akun tidak dapat diubah secara langsung demi keamanan verifikasi pesanan.
                </p>
              </div>

            </div>

            {/* Password Section */}
            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-4 text-xs">
              <div>
                <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                  Ubah Kata Sandi (Opsional)
                </h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Kosongkan jika tidak ingin mengganti kata sandi akun Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang kata sandi"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-end gap-3">
              <Link
                to="/akun/pesanan"
                className="px-5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
              >
                Batal
              </Link>
              
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
              </button>
            </div>

          </form>

        </div>

      </div>

    </div>
  );
};
