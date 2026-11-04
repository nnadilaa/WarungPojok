import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Boxes, 
  ShoppingBag, 
  TrendingUp, 
  DollarSign, 
  LineChart, 
  Settings, 
  Store, 
  LogOut, 
  Sun, 
  Moon, 
  Menu, 
  X,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, isAdmin, quickSwitchUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const navItems = [
    { label: 'Dashboard Ringkasan', path: '/admin', icon: LayoutDashboard },
    { label: 'Produk & Kategori', path: '/admin/produk', icon: Package },
    { label: 'Persediaan & Stok', path: '/admin/persediaan', icon: Boxes },
    { label: 'Manajemen Pesanan', path: '/admin/pesanan', icon: ShoppingBag },
    { label: 'Pengeluaran Toko', path: '/admin/pengeluaran', icon: DollarSign },
    { label: 'Laporan & HPP', path: '/admin/laporan', icon: LineChart },
    { label: 'Riwayat Harga Pasar', path: '/admin/riwayat-harga', icon: TrendingUp },
    { label: 'Pengaturan Toko', path: '/admin/pengaturan', icon: Settings },
  ];

  const isActive = (path: string) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  // If not admin, provide access grant button for reviewer
  if (!isAdmin) {
    return (
      <div className="py-16 text-center max-w-md mx-auto space-y-4">
        <div className="w-14 h-14 rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Akses Khusus Administrator Toko
        </h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Anda saat ini masuk sebagai pelanggan umum ({currentUser?.name || 'Tamu'}). Untuk meninjau panel admin pada showcase PKL ini, silakan beralih ke akun Admin.
        </p>
        <div className="pt-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => quickSwitchUser('admin')}
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
          >
            🛡️ Beralih ke Peran Admin (Ibu Rahmawati)
          </button>
          <Link
            to="/"
            className="text-xs text-stone-500 hover:text-emerald-700 py-1"
          >
            Kembali ke Toko
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 dark:bg-[#0c1211] text-stone-900 dark:text-stone-100 flex flex-col transition-colors">
      
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#131c1a] border-b border-stone-200 dark:border-stone-800 px-4 sm:px-6 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="lg:hidden p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/admin" className="flex items-center gap-2 font-extrabold text-base text-emerald-800 dark:text-emerald-300">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
            <span>Warung Pojok • Admin</span>
          </Link>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-stone-600" />}
          </button>

          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 font-semibold text-stone-700 dark:text-stone-300 transition-colors"
          >
            <Store className="w-3.5 h-3.5 text-emerald-600" />
            <span>Lihat Toko (Storefront)</span>
          </Link>

          <div className="flex items-center gap-2 pl-2 border-l border-stone-200 dark:border-stone-800">
            <div className="w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
              A
            </div>
            <div className="hidden md:block">
              <span className="font-bold block truncate max-w-[120px]">{currentUser?.name}</span>
              <span className="text-[10px] text-emerald-600 font-medium block">Owner / Admin</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Admin Workspace with Sidebar */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto p-4 sm:p-6 gap-6">
        
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 space-y-1 bg-white dark:bg-[#131c1a] rounded-3xl p-4 border border-stone-200/90 dark:border-stone-800 shadow-xs h-fit sticky top-20">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Navigasi Operasional
          </div>

          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <item.icon className={`w-4 h-4 ${active ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'}`} />
                  <span>{item.label}</span>
                </div>
                {active && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-stone-100 dark:border-stone-800">
            <button
              type="button"
              onClick={() => {
                quickSwitchUser('customer');
                navigate('/');
              }}
              className="w-full text-left px-3.5 py-2 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs flex items-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Mode Admin</span>
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Modal */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden flex">
            <div className="w-72 bg-white dark:bg-stone-900 h-full p-5 space-y-2 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                <span className="font-bold text-sm text-stone-900 dark:text-stone-100">Menu Admin Toko</span>
                <button type="button" onClick={() => setMobileSidebarOpen(false)}>
                  <X className="w-5 h-5 text-stone-400" />
                </button>
              </div>

              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    isActive(item.path)
                      ? 'bg-emerald-700 text-white'
                      : 'text-stone-700 dark:text-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Content Outlet */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

      </div>

    </div>
  );
};
