import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Store, 
  Search, 
  ShoppingBag, 
  User as UserIcon, 
  Sun, 
  Moon, 
  Menu, 
  X, 
  ChevronDown, 
  ShieldCheck, 
  LogOut,
  PackageCheck,
  ArrowRight,
  Bell,
  CheckCheck,
  Truck,
  Receipt,
  Tag,
  Sparkles,
  Clock,
  MapPin
} from 'lucide-react';
import { ConfirmationDialog } from '../common/ConfirmationDialog';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { storeService } from '../../services/storeService';
import { notificationService, StoreNotification } from '../../services/notificationService';
import { Product } from '../../types';
import { formatRupiah, formatDate } from '../../utils';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { itemCount } = useCart();
  const { currentUser, isAuthenticated, isAdmin, logout, quickSwitchUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  // Sync notifications on mount and interval
  useEffect(() => {
    const syncNotifs = () => {
      setNotifications(notificationService.getNotifications().slice(0, 5));
      setUnreadCount(notificationService.getUnreadCount());
    };
    syncNotifs();
    const interval = setInterval(syncNotifs, 3000);
    return () => clearInterval(interval);
  }, []);

  // Live search filtering
  useEffect(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (trimmed.length > 0) {
      const allProducts = storeService.getProducts();
      const filtered = allProducts.filter(p => 
        p.isActive && (
          p.name.toLowerCase().includes(trimmed) ||
          p.categoryId.toLowerCase().includes(trimmed) ||
          (p.brand && p.brand.toLowerCase().includes(trimmed)) ||
          p.description.toLowerCase().includes(trimmed)
        )
      ).slice(0, 5);
      setSearchResults(filtered);
      setIsSearchOpen(true);
    } else {
      setSearchResults([]);
      setIsSearchOpen(false);
    }
  }, [searchQuery]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current && 
        !searchContainerRef.current.contains(e.target as Node) &&
        mobileSearchRef.current &&
        !mobileSearchRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(e.target as Node)
      ) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchOpen(false);
      navigate(`/produk?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  const handleSelectProduct = (slug: string) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setMobileMenuOpen(false);
    navigate(`/produk/${slug}`);
  };

  const handleNotificationClick = (notif: StoreNotification) => {
    notificationService.markAsRead(notif.id);
    setUnreadCount(notificationService.getUnreadCount());
    setNotifDropdownOpen(false);
    if (notif.linkUrl) {
      navigate(notif.linkUrl);
    } else {
      navigate('/notifikasi');
    }
  };

  const handleMarkAllRead = () => {
    notificationService.markAllAsRead();
    setUnreadCount(0);
    setNotifications(notificationService.getNotifications().slice(0, 5));
  };

  const navLinks = [
    { label: 'Beranda', path: '/' },
    { label: 'Produk', path: '/produk' },
    { label: 'Promo', path: '/promo' },
    { label: 'Tentang Kami', path: '/tentang-kami' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const getNotifIcon = (type: StoreNotification['type']) => {
    switch (type) {
      case 'shipping':
        return <Truck className="w-3.5 h-3.5 text-emerald-600" />;
      case 'payment':
        return <Receipt className="w-3.5 h-3.5 text-blue-600" />;
      case 'promo':
        return <Tag className="w-3.5 h-3.5 text-amber-500" />;
      case 'price':
        return <Sparkles className="w-3.5 h-3.5 text-purple-600" />;
      default:
        return <Bell className="w-3.5 h-3.5 text-stone-500" />;
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#121a18]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-3 sm:gap-4 lg:gap-6">
            
            {/* 1. Brand Logo & Title: WarungPojok */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <div className="w-10 h-10 rounded-xl bg-emerald-700 dark:bg-emerald-600 flex items-center justify-center text-white shadow-sm group-hover:bg-emerald-800 transition-colors">
                <Store className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg leading-tight text-emerald-900 dark:text-emerald-300 tracking-tight">
                  WarungPojok
                </span>
                <span className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">
                  Sembako Segar & Terpercaya
                </span>
              </div>
            </Link>

            {/* 2. Desktop Live Search Bar with Instant Suggestions */}
            <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-sm lg:max-w-md relative">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchQuery.trim().length > 0) setIsSearchOpen(true);
                  }}
                  placeholder="Cari beras, minyak, telur, bumbu..."
                  className="w-full pl-9 pr-9 py-2 text-xs lg:text-sm rounded-full bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 border border-transparent focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-stone-900 focus:outline-none transition-all shadow-inner"
                />
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchOpen(false);
                    }}
                    className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Desktop Live Suggestions Dropdown */}
              {isSearchOpen && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-stone-900 rounded-2xl shadow-xl border border-stone-200 dark:border-stone-800 py-2 z-50 overflow-hidden animate-in fade-in duration-100">
                  {searchResults.length > 0 ? (
                    <div>
                      <div className="px-3.5 py-1 text-[11px] font-semibold text-stone-400 dark:text-stone-500 uppercase tracking-wider">
                        Produk Ditemukan ({searchResults.length})
                      </div>
                      <div className="divide-y divide-stone-100 dark:divide-stone-800">
                        {searchResults.map((product) => {
                          const lowestPrice = Math.min(...product.saleOptions.map(o => o.price));
                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => handleSelectProduct(product.slug)}
                              className="w-full text-left px-3.5 py-2.5 flex items-center gap-3 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition-colors group"
                            >
                              <img
                                src={product.imageUrls[0]}
                                alt={product.name}
                                className="w-10 h-10 object-cover rounded-lg bg-stone-100 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                                  {product.name}
                                </p>
                                <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                                  {product.shortDescription || `${product.baseUnit.label}`}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400">
                                  {formatRupiah(lowestPrice)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="p-2 border-t border-stone-100 dark:border-stone-800">
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full py-2 px-3 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                        >
                          <span>Lihat semua hasil untuk "{searchQuery}"</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="px-4 py-4 text-center text-xs text-stone-500">
                      Tidak ada produk sembako yang cocok dengan "{searchQuery}"
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Navigation Links (Beranda, Produk, Promo, Tentang Kami) */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`transition-colors py-1 ${
                    isActive(link.path)
                      ? 'text-emerald-800 dark:text-emerald-400 font-semibold border-b-2 border-emerald-600'
                      : 'text-stone-600 dark:text-stone-300 hover:text-emerald-700 dark:hover:text-emerald-300'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* 4. Right Controls: Theme Toggle, Notifications, Cart, and User / Login */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              
              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                className="p-2 rounded-full text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-stone-600" />}
              </button>

              {/* Notification Bell with Dropdown (Hover on Desktop, Tap on Mobile) */}
              <div 
                ref={notifDropdownRef} 
                className="relative"
                onMouseEnter={() => {
                  if (window.innerWidth >= 768) setNotifDropdownOpen(true);
                }}
              >
                <button
                  type="button"
                  onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                  title="Notifikasi"
                  className="p-2 rounded-full text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors relative"
                  aria-label="Notifikasi"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Dropdown Menu */}
                {notifDropdownOpen && (
                  <div 
                    onMouseLeave={() => {
                      if (window.innerWidth >= 768) setNotifDropdownOpen(false);
                    }}
                    className="absolute right-0 sm:right-auto sm:-left-36 mt-2 w-80 sm:w-96 bg-white dark:bg-[#15201d] rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 py-2 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
                  >
                    <div className="px-4 py-2.5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100">
                          Notifikasi Pelanggan
                        </h4>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-red-100 dark:bg-red-950 text-red-600 text-[10px] font-bold">
                            {unreadCount} baru
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="w-3 h-3" />
                          <span>Tandai dibaca</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/80">
                      {notifications.length > 0 ? (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`p-3 text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
                              n.isRead
                                ? 'hover:bg-stone-50 dark:hover:bg-stone-800/40 opacity-80'
                                : 'bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            <div className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center shrink-0 mt-0.5">
                              {getNotifIcon(n.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <p className={`text-xs truncate ${!n.isRead ? 'font-bold text-stone-900 dark:text-stone-100' : 'font-medium text-stone-700 dark:text-stone-300'}`}>
                                  {n.title}
                                </p>
                                {!n.isRead && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-stone-500 dark:text-stone-400 line-clamp-2 mt-0.5 leading-snug">
                                {n.message}
                              </p>
                              <span className="text-[10px] text-stone-400 block mt-1">
                                {formatDate(n.createdAt)}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-6 text-center text-xs text-stone-400">
                          Belum ada notifikasi baru
                        </div>
                      )}
                    </div>

                    <div className="p-2 border-t border-stone-100 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/60">
                      <Link
                        to="/notifikasi"
                        onClick={() => setNotifDropdownOpen(false)}
                        className="w-full py-2 text-center text-xs font-bold text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-xl transition-colors block"
                      >
                        Tampilkan Semua Notifikasi →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Cart Button */}
              <Link
                to="/keranjang"
                className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-emerald-800 dark:bg-emerald-700 text-white hover:bg-emerald-900 dark:hover:bg-emerald-600 transition-colors text-xs sm:text-sm font-semibold shadow-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">Keranjang</span>
                <span className="bg-emerald-700 dark:bg-emerald-800 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                  {itemCount}
                </span>
              </Link>

              {/* User Dropdown / Login */}
              {isAuthenticated && currentUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs text-stone-800 dark:text-stone-200 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                      {currentUser.name.charAt(0)}
                    </div>
                    <span className="hidden md:inline font-medium max-w-[100px] truncate">
                      {currentUser.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-stone-900 rounded-xl shadow-lg border border-stone-200 dark:border-stone-800 py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-3.5 py-2 border-b border-stone-100 dark:border-stone-800">
                        <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">{currentUser.name}</p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">{currentUser.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {currentUser.role === 'admin' ? '🛡️ Administrator Toko' : '🛒 Pelanggan WarungPojok'}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link
                          to="/akun/profil"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                        >
                          <UserIcon className="w-4 h-4 text-emerald-600" />
                          <span>Profil Saya</span>
                        </Link>

                        <Link
                          to="/akun/pesanan"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                        >
                          <PackageCheck className="w-4 h-4 text-emerald-600" />
                          <span>Riwayat Pesanan</span>
                        </Link>

                        <Link
                          to="/akun/alamat"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                        >
                          <MapPin className="w-4 h-4 text-emerald-600" />
                          <span>Alamat Tersimpan</span>
                        </Link>

                        <Link
                          to="/notifikasi"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                        >
                          <Bell className="w-4 h-4 text-emerald-600" />
                          <span>Notifikasi ({unreadCount})</span>
                        </Link>

                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-stone-700 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-medium text-emerald-700 dark:text-emerald-400"
                          >
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            <span>Dashboard Admin Toko</span>
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-stone-100 dark:border-stone-800 pt-1">
                        <div className="px-3.5 py-1 text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                          Uji Showcase PKL
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            quickSwitchUser(currentUser.role === 'admin' ? 'customer' : 'admin');
                            setUserDropdownOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-1.5 text-stone-600 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800"
                        >
                          Beralih ke peran {currentUser.role === 'admin' ? 'Pembeli' : 'Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            setShowLogoutDialog(true);
                          }}
                          className="w-full flex items-center gap-2 text-left px-3.5 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Keluar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/masuk"
                  className="px-4 py-1.5 rounded-full border border-emerald-700 dark:border-emerald-500 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs sm:text-sm font-semibold transition-colors"
                >
                  Masuk
                </Link>
              )}

              {/* Mobile Hamburger Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

            </div>

          </div>

          {/* Mobile Search Bar & Dropdown */}
          <div ref={mobileSearchRef} className="mt-2.5 md:hidden relative">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchQuery.trim().length > 0) setIsSearchOpen(true);
                }}
                placeholder="Cari beras, minyak, telur, bumbu..."
                className="w-full pl-9 pr-9 py-2 text-xs rounded-full bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 border border-transparent focus:border-emerald-600 focus:bg-white dark:focus:bg-stone-900 focus:outline-none transition-all shadow-inner"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchOpen(false);
                  }}
                  className="p-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* Mobile Search Dropdown */}
            {isSearchOpen && (
              <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-stone-900 rounded-2xl shadow-xl border border-stone-200 dark:border-stone-800 py-2 z-50 overflow-hidden animate-in fade-in duration-100">
                {searchResults.length > 0 ? (
                  <div>
                    <div className="px-3.5 py-1 text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                      Hasil Pencarian
                    </div>
                    <div className="divide-y divide-stone-100 dark:divide-stone-800">
                      {searchResults.map((product) => {
                        const lowestPrice = Math.min(...product.saleOptions.map(o => o.price));
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => handleSelectProduct(product.slug)}
                            className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <img
                              src={product.imageUrls[0]}
                              alt={product.name}
                              className="w-8 h-8 object-cover rounded-md bg-stone-100 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-stone-900 dark:text-stone-100 truncate">
                                {product.name}
                              </p>
                              <p className="text-[10px] text-stone-400 truncate">
                                {product.shortDescription || product.baseUnit.label}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                              {formatRupiah(lowestPrice)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="p-2 border-t border-stone-100 dark:border-stone-800">
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="w-full py-1.5 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg"
                      >
                        Buka semua hasil ({searchQuery})
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="px-3 py-3 text-center text-xs text-stone-500">
                    Tidak ditemukan sembako "{searchQuery}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 pt-2 pb-6 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive(link.path)
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800'
                }`}
              >
                {link.label}
              </Link>
            ))}
            
            <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-col gap-2">
              <Link
                to="/notifikasi"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 text-sm text-stone-700 dark:text-stone-200"
              >
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-600" />
                  <span>Notifikasi</span>
                </div>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-xs font-bold">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/akun/pesanan"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-stone-700 dark:text-stone-200"
              >
                <PackageCheck className="w-4 h-4 text-emerald-600" />
                <span>Riwayat Pesanan</span>
              </Link>

              <Link
                to="/akun/profil"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-stone-700 dark:text-stone-200"
              >
                <UserIcon className="w-4 h-4 text-emerald-600" />
                <span>Profil Saya</span>
              </Link>

              <Link
                to="/akun/alamat"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-stone-700 dark:text-stone-200"
              >
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>Alamat Tersimpan</span>
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Panel Admin Toko</span>
                </Link>
              )}

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowLogoutDialog(true);
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Logout Confirmation Dialog */}
        <ConfirmationDialog
          isOpen={showLogoutDialog}
          title="Konfirmasi Keluar Akun"
          message="Apakah Anda yakin ingin keluar dari akun WarungPojok? Anda perlu masuk kembali untuk mengakses keranjang dan riwayat pesanan."
          confirmText="Ya, Keluar Akun"
          cancelText="Batal"
          variant="danger"
          onConfirm={() => {
            setShowLogoutDialog(false);
            logout();
            navigate('/masuk', { replace: true });
          }}
          onCancel={() => setShowLogoutDialog(false)}
        />
      </header>
    </>
  );
};
