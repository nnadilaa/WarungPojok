import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  FolderTree, 
  Boxes, 
  Users, 
  Receipt, 
  LineChart, 
  Settings, 
  HelpCircle, 
  LogOut, 
  ChevronLeft, 
  ChevronRight, 
  Store,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';

interface AdminSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const { shouldRender: shouldRenderMobile, isClosing: isMobileClosing } = useAnimatedPresence(mobileOpen, 190);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navSections = [
    {
      title: 'Main',
      items: [
        { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, exact: true },
        { label: 'Pesanan', path: '/admin/pesanan', icon: ShoppingBag },
        { label: 'Produk', path: '/admin/produk', icon: Package },
        { label: 'Kategori', path: '/admin/kategori', icon: FolderTree },
        { label: 'Inventaris', path: '/admin/persediaan', icon: Boxes },
      ],
    },
    {
      title: 'Business',
      items: [
        { label: 'Pelanggan', path: '/admin/pelanggan', icon: Users },
        { label: 'Pengeluaran', path: '/admin/pengeluaran', icon: Receipt },
        { label: 'Laporan & Analitik', path: '/admin/laporan', icon: LineChart },
      ],
    },
    {
      title: 'System',
      items: [
        { label: 'Pengaturan', path: '/admin/pengaturan', icon: Settings },
        { label: 'Bantuan', path: '/admin/bantuan', icon: HelpCircle },
      ],
    },
  ];

  const isActive = (path: string, exact?: boolean) => {
    if (exact || path === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderNavList = (isMobile: boolean = false) => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {(!isCollapsed || isMobile) && (
              <div className="px-3 text-[10px] font-black uppercase tracking-wider text-stone-400 dark:text-stone-500 mb-1.5">
                {section.title}
              </div>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.path, item.exact);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => isMobile && onCloseMobile()}
                    title={isCollapsed && !isMobile ? item.label : undefined}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold wp-btn relative group ${
                      active
                        ? 'bg-emerald-700 text-white shadow-xs dark:bg-emerald-600'
                        : 'text-stone-600 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-300 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40'
                    } ${isCollapsed && !isMobile ? 'justify-center px-2' : ''}`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                      active 
                        ? 'text-white' 
                        : 'text-stone-500 dark:text-stone-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400'
                    }`} />
                    
                    {(!isCollapsed || isMobile) && (
                      <span className="truncate">{item.label}</span>
                    )}

                    {/* Active accent pill on the right for expanded desktop view */}
                    {active && (!isCollapsed || isMobile) && (
                      <span className="ml-auto w-1.5 h-4 bg-emerald-300 rounded-full" />
                    )}

                    {/* Tooltip for collapsed desktop */}
                    {isCollapsed && !isMobile && (
                      <div className="absolute left-full ml-2 px-2.5 py-1 bg-stone-900 text-white text-[11px] font-medium rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap shadow-md">
                        {item.label}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Area: Exit & Quick Help */}
      <div className="pt-4 border-t border-stone-200/80 dark:border-stone-800 space-y-2">
        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed && !isMobile ? 'Keluar Mode Admin' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors ${
            isCollapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!isCollapsed || isMobile) && (
            <span className="truncate">Keluar Mode Admin</span>
          )}
        </button>

        {(!isCollapsed || isMobile) && (
          <div className="p-3 bg-stone-50 dark:bg-[#111917] rounded-2xl border border-stone-200/80 dark:border-stone-800/80 text-[11px] text-stone-500 dark:text-stone-400">
            <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
              {currentUser?.name || 'Ibu Rahmawati'}
            </div>
            <div className="text-[10px] text-emerald-600 font-semibold">
              Owner • Administrator
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside 
        className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-[#131c1a] border border-stone-200/90 dark:border-stone-800 rounded-3xl p-4 shadow-xs sticky top-20 h-[calc(100vh-100px)] transition-[width,background-color,border-color] duration-250 ease-out ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Collapse toggle header */}
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-stone-100 dark:border-stone-800/80">
          {!isCollapsed && (
            <div className="flex items-center gap-2 wp-fade-in">
              <div className="w-6 h-6 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black text-xs">
                W
              </div>
              <span className="font-extrabold text-xs text-stone-800 dark:text-stone-200">
                Menu Toko
              </span>
            </div>
          )}
          
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn ${
              isCollapsed ? 'mx-auto' : ''
            }`}
            title={isCollapsed ? 'Perlebar Sidebar' : 'Ciutkan Sidebar'}
            aria-label={isCollapsed ? 'Perlebar Sidebar' : 'Ciutkan Sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Scrollable Nav List */}
        <div className="flex-1 overflow-y-auto pr-0.5 custom-scrollbar">
          {renderNavList(false)}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {shouldRenderMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <div 
            className={`fixed inset-0 bg-black/60 backdrop-blur-xs ${
              isMobileClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
            }`}
            onClick={!isMobileClosing ? onCloseMobile : undefined}
          />

          {/* Drawer Body */}
          <div
            className={`relative w-72 max-w-[85vw] bg-white dark:bg-[#131c1a] h-full p-5 shadow-2xl flex flex-col z-10 overflow-y-auto wp-theme-surface ${
              isMobileClosing ? 'wp-drawer-left-exit' : 'wp-drawer-left-enter'
            }`}
          >
            <div className="flex items-center justify-between pb-4 mb-3 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-stone-900 dark:text-stone-100">
                    WarungPojok
                  </h3>
                  <p className="text-[10px] text-stone-400">Admin Panel PKL</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={onCloseMobile}
                aria-label="Tutup Menu Admin"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1">
              {renderNavList(true)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
