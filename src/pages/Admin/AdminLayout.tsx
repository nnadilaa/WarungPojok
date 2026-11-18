import React, { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  Store, 
  Sun, 
  Moon, 
  Menu, 
  ShieldCheck,
  Search,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { AdminSidebar } from '../../components/admin/AdminSidebar';

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { currentUser, isAdmin, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Tunggu resolusi status sesi auth agar tidak memblokir admin saat refresh halaman
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#faf8f5] dark:bg-[#0c1211]">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-stone-500 font-medium">Memverifikasi hak akses admin...</p>
      </div>
    );
  }

  // If not admin, provide access grant button for reviewer
  if (!isAdmin) {
    return (
      <div className="py-20 text-center max-w-md mx-auto px-4 space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto shadow-xs">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
            Akses Khusus Administrator Toko
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
            Anda saat ini masuk sebagai akun pelanggan ({currentUser?.name || 'Tamu'}). Untuk meninjau modul operasional & laporan keuangan pada demo PKL ini, silakan beralih ke peran Admin.
          </p>
        </div>
        <div className="pt-2 flex flex-col gap-2.5">
          <Link
            to="/masuk"
            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Masuk dengan Akun Administrator</span>
          </Link>
          <Link
            to="/"
            className="text-xs text-stone-500 hover:text-emerald-700 py-1 font-semibold"
          >
            ← Kembali ke Katalog Toko
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] dark:bg-[#0c1211] text-stone-900 dark:text-stone-100 flex flex-col wp-theme-surface">
      
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#131c1a]/95 backdrop-blur-md border-b border-stone-200/90 dark:border-stone-800 px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-2xs wp-theme-surface">
        
        {/* Left: Hamburger & Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn"
            title="Buka Menu"
            aria-label="Buka Menu Admin"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/admin" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black shadow-xs group-hover:scale-105 transition-transform">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-sm tracking-tight text-emerald-900 dark:text-emerald-200">
                  WarungPojok
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  ADMIN
                </span>
              </div>
              <span className="text-[9px] text-stone-400 block -mt-0.5">
                Sistem Informasi Toko Sembako
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Search Bar (Desktop) */}
        <div className="hidden md:flex items-center flex-1 max-w-xs mx-6">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari menu, produk, pesanan..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const val = (e.target as HTMLInputElement).value.trim();
                  if (val) navigate(`/admin/produk?q=${encodeURIComponent(val)}`);
                }
              }}
              className="w-full pl-8 pr-3 py-1.5 bg-stone-100/80 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 rounded-xl text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 focus:outline-hidden focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Right: Actions, Theme, Storefront link, User Profile */}
        <div className="flex items-center gap-3 text-xs">
          
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn"
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
            aria-label={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-stone-600" />}
          </button>

          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 font-bold text-stone-700 dark:text-stone-300 wp-btn shadow-2xs"
          >
            <Store className="w-3.5 h-3.5 text-emerald-600" />
            <span>Lihat Toko</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </Link>

          {/* User Profile Capsule */}
          <div className="flex items-center gap-2 pl-2 border-l border-stone-200 dark:border-stone-800">
            <div className="w-7 h-7 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
              R
            </div>
            <div className="hidden sm:block text-left">
              <span className="font-extrabold block text-xs truncate max-w-[120px] text-stone-900 dark:text-stone-100 leading-tight">
                {currentUser?.name || 'Ibu Rahmawati'}
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold block leading-tight">
                Owner • Admin
              </span>
            </div>
          </div>

        </div>
      </header>

      {/* Main Admin Workspace with Sidebar */}
      <div className="flex-1 flex w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 gap-6 min-w-0">
        
        {/* Sidebar Component */}
        <AdminSidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        {/* Dynamic Page Outlet */}
        <main className="flex-1 min-w-0 w-full">
          <div key={pathname} className="wp-page-enter">
            <Outlet />
          </div>
        </main>

      </div>

    </div>
  );
};
