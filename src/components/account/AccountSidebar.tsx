import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  User, 
  Package, 
  MapPin, 
  Tag, 
  LogOut, 
  MessageCircle, 
  Pencil, 
  ShieldCheck,
  ChevronRight,
  Store
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { storeService } from '../../services/storeService';
import { addressService } from '../../services/addressService';
import { ConfirmationDialog } from '../common/ConfirmationDialog';

interface AccountSidebarProps {
  orderCount?: number;
}

export const AccountSidebar: React.FC<AccountSidebarProps> = ({ orderCount }) => {
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const settings = storeService.getSettings();

  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const displayName = currentUser?.name || 'Nadila Safitri';
  const displayEmail = currentUser?.email || 'nadila.safitri@gmail.com';
  const userId = currentUser?.uid || 'usr-customer-nadila';
  
  // Calculate dynamic address count
  const addressCount = addressService.getAddresses(userId).length;

  // Calculate initials (e.g. "Nadila Safitri" -> "NS")
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'NS';

  const menuItems = [
    {
      label: 'Profil Saya',
      path: '/akun/profil',
      icon: User,
      badge: null,
      hasChevron: true,
    },
    {
      label: 'Riwayat Pesanan',
      path: '/akun/pesanan',
      icon: Package,
      badge: (
        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-700 text-white">
          {orderCount !== undefined ? orderCount : 12}
        </span>
      ),
      hasChevron: false,
    },
    {
      label: 'Alamat Tersimpan',
      path: '/akun/alamat',
      icon: MapPin,
      badge: <span className="text-xs text-stone-400 font-medium">{addressCount} alamat</span>,
      hasChevron: false,
    },
    {
      label: 'Notifikasi & Kupon',
      path: '/notifikasi',
      icon: Tag,
      badge: <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />,
      hasChevron: false,
    },
  ];

  const handleConfirmLogout = () => {
    setShowLogoutDialog(false);
    logout();
    // Redirect to login page and replace history stack so back button cannot re-enter private area
    navigate('/masuk', { replace: true });
  };

  return (
    <aside className="space-y-4">
      {/* 1. Profile Summary Card */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs text-center relative overflow-hidden wp-theme-surface">
        {/* Avatar with edit button */}
        <div className="relative inline-block mx-auto mb-3">
          <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-extrabold text-2xl flex items-center justify-center border-4 border-white dark:border-[#15201d] shadow-sm">
            {initials}
          </div>
          <Link
            to="/akun/profil"
            title="Ubah Foto / Profil"
            className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center shadow-xs wp-btn"
          >
            <Pencil className="w-3 h-3" />
          </Link>
        </div>

        <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100 tracking-tight">
          {displayName}
        </h3>
        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate max-w-full">
          {displayEmail}
        </p>

        {/* Member Tag */}
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Warga Setia Tebet</span>
        </div>
      </div>

      {/* 2. Navigation Menu */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl p-3 border border-stone-200/90 dark:border-stone-800 shadow-xs divide-y divide-stone-100 dark:divide-stone-800/80 wp-theme-surface">
        <div className="space-y-1 pb-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.label}
                to={item.path}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-semibold wp-btn ${
                  isActive
                    ? 'bg-emerald-800 dark:bg-emerald-700 text-white shadow-xs'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-stone-500 dark:text-stone-400'}`} />
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-2">
                  {item.badge}
                  {item.hasChevron && !isActive && (
                    <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Log Out Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowLogoutDialog(true)}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 wp-btn"
          >
            <LogOut className="w-4 h-4 text-red-500" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* 3. Customer Support Card */}
      <div className="bg-emerald-50/70 dark:bg-emerald-950/40 rounded-3xl p-5 border border-emerald-200/80 dark:border-emerald-900/60 space-y-3 wp-theme-surface">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-xs text-stone-900 dark:text-stone-100">
              Butuh bantuan belanja?
            </h4>
            <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5 leading-snug">
              Chat WarungPojok via WhatsApp untuk respon cepat 5 menit!
            </p>
          </div>
        </div>

        <a
          href={`https://wa.me/${(settings.whatsappNumber || '081288997766').replace(/[^0-9]/g, '')}?text=Halo%20WarungPojok%2C%20saya%20butuh%20bantuan%20pesanan%20saya`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold wp-btn flex items-center justify-center gap-2 shadow-xs"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Chat WhatsApp</span>
        </a>
      </div>

      {/* Confirmation Dialog on Logout */}
      <ConfirmationDialog
        isOpen={showLogoutDialog}
        title="Konfirmasi Keluar Akun"
        message="Apakah Anda yakin ingin keluar dari akun WarungPojok? Anda perlu masuk kembali untuk mengakses keranjang dan riwayat pesanan."
        confirmText="Ya, Keluar Akun"
        cancelText="Batal"
        variant="danger"
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </aside>
  );
};
