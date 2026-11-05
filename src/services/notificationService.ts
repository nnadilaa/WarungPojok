export interface StoreNotification {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'shipping' | 'promo' | 'price';
  createdAt: string;
  isRead: boolean;
  linkUrl?: string;
}

const STORAGE_KEY = 'wp_notifications_v1';

const INITIAL_NOTIFICATIONS: StoreNotification[] = [
  {
    id: 'notif-1',
    title: 'Pesanan Sedang Dikirim 🛵',
    message: 'Pesanan #WP-20261103-0012 sedang diantar oleh Kurir Warung - Mas Budi menuju alamat Anda.',
    type: 'shipping',
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
    isRead: false,
    linkUrl: '/akun/pesanan',
  },
  {
    id: 'notif-2',
    title: 'Simulasi Pembayaran Berhasil! 🎉',
    message: 'Pembayaran pesanan #WP-20261103-0015 telah diverifikasi. Pesanan sedang disiapkan di warung.',
    type: 'payment',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45 mins ago
    isRead: false,
    linkUrl: '/akun/pesanan',
  },
  {
    id: 'notif-3',
    title: 'Promo Spesial Sembako Pekan Ini! 🌾',
    message: 'Beras Ramos Setra Pulen 5kg diskon 9% dan Minyak Goreng 2L harga spesial tetangga.',
    type: 'promo',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5 hours ago
    isRead: true,
    linkUrl: '/promo',
  },
  {
    id: 'notif-4',
    title: 'Harga Telur Ayam Turun Hari Ini 📉',
    message: 'Harga telur ayam ras turun Rp1.500/kg dari pasar induk pagi ini. Yuk borong selagi segar!',
    type: 'price',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
    isRead: true,
    linkUrl: '/produk',
  },
  {
    id: 'notif-5',
    title: 'Pesanan Selesai Diterima ✨',
    message: 'Pesanan #WP-20261028-0041 telah selesai. Jangan lupa berikan ulasan produk ya!',
    type: 'order',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), // 3 days ago
    isRead: true,
    linkUrl: '/akun/pesanan',
  },
];

function loadNotifications(): StoreNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveNotifications(INITIAL_NOTIFICATIONS);
      return INITIAL_NOTIFICATIONS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading notifications:', err);
    return INITIAL_NOTIFICATIONS;
  }
}

function saveNotifications(data: StoreNotification[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Error saving notifications:', err);
  }
}

let notificationCache: StoreNotification[] = loadNotifications();

export const notificationService = {
  getNotifications(): StoreNotification[] {
    return [...notificationCache].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  getUnreadCount(): number {
    return notificationCache.filter((n) => !n.isRead).length;
  },

  markAsRead(id: string): void {
    notificationCache = notificationCache.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    saveNotifications(notificationCache);
  },

  markAllAsRead(): void {
    notificationCache = notificationCache.map((n) => ({ ...n, isRead: true }));
    saveNotifications(notificationCache);
  },

  deleteNotification(id: string): void {
    notificationCache = notificationCache.filter((n) => n.id !== id);
    saveNotifications(notificationCache);
  },

  clearAll(): void {
    notificationCache = [];
    saveNotifications(notificationCache);
  },

  addNotification(notif: Omit<StoreNotification, 'id' | 'createdAt' | 'isRead'>): StoreNotification {
    const newNotif: StoreNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    notificationCache = [newNotif, ...notificationCache];
    saveNotifications(notificationCache);
    return newNotif;
  },
};
