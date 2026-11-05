import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Bell, 
  Check, 
  CheckCheck, 
  Trash2, 
  Truck, 
  Receipt, 
  Tag, 
  Sparkles, 
  ArrowRight, 
  ChevronRight,
  Clock,
  ExternalLink
} from 'lucide-react';
import { notificationService, StoreNotification } from '../../services/notificationService';
import { formatDate } from '../../utils';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<StoreNotification[]>(() => 
    notificationService.getNotifications()
  );
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const refreshNotifications = () => {
    setNotifications(notificationService.getNotifications());
  };

  const handleMarkAsRead = (id: string, linkUrl?: string) => {
    notificationService.markAsRead(id);
    refreshNotifications();
    if (linkUrl) {
      navigate(linkUrl);
    }
  };

  const handleMarkAllAsRead = () => {
    notificationService.markAllAsRead();
    refreshNotifications();
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    notificationService.deleteNotification(id);
    refreshNotifications();
  };

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    return true;
  });

  const getNotificationIcon = (type: StoreNotification['type']) => {
    switch (type) {
      case 'shipping':
        return {
          icon: Truck,
          color: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400',
        };
      case 'payment':
        return {
          icon: Receipt,
          color: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400',
        };
      case 'promo':
        return {
          icon: Tag,
          color: 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400',
        };
      case 'price':
        return {
          icon: Sparkles,
          color: 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400',
        };
      default:
        return {
          icon: Bell,
          color: 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300',
        };
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Pusat Notifikasi
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight flex items-center gap-2.5">
            <Bell className="w-7 h-7 text-emerald-700 dark:text-emerald-400" />
            <span>Notifikasi Belanja</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
            Informasi status pesanan, verifikasi pembayaran, promo sembako, dan harga pasar.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold transition-colors"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Tandai Semua Dibaca ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            filter === 'all'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:text-stone-900'
          }`}
        >
          Semua ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            filter === 'unread'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:text-stone-900'
          }`}
        >
          Belum Dibaca ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-12 text-center border border-stone-200/90 dark:border-stone-800 space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-400 flex items-center justify-center mx-auto">
            <Bell className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
            {filter === 'unread' ? 'Semua Notifikasi Sudah Dibaca' : 'Belum Ada Notifikasi'}
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
            Aktivitas pemesanan sembako dan info diskon pasar akan muncul di sini secara real-time.
          </p>
          <Link
            to="/produk"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-800 text-white rounded-full text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-sm"
          >
            <span>Mulai Belanja</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const visual = getNotificationIcon(item.type);
            const Icon = visual.icon;

            return (
              <div
                key={item.id}
                onClick={() => handleMarkAsRead(item.id, item.linkUrl)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-4 group ${
                  item.isRead
                    ? 'bg-white dark:bg-[#15201d] border-stone-200/80 dark:border-stone-800 hover:border-emerald-500/50'
                    : 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/80 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {/* Icon */}
                  <div className={`w-10 h-10 rounded-2xl ${visual.color} flex items-center justify-center shrink-0 mt-0.5`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Body */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={`text-sm font-bold text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors ${
                        !item.isRead ? 'font-extrabold' : ''
                      }`}>
                        {item.title}
                      </h4>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
                      {item.message}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-stone-400 pt-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatDate(item.createdAt)}</span>
                      {item.linkUrl && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-0.5">
                            Buka Halaman <ChevronRight className="w-3 h-3" />
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleDelete(item.id, e)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    title="Hapus notifikasi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
