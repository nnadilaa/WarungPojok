import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  ChevronRight, 
  Search, 
  Copy, 
  Check, 
  Clock, 
  Truck, 
  CheckCircle2, 
  XCircle, 
  Package, 
  Coffee, 
  Egg, 
  Droplet, 
  Wheat, 
  RotateCcw, 
  Star, 
  CreditCard, 
  ShoppingBag,
  ExternalLink,
  ChevronDown,
  Sparkles,
  Receipt
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { firebaseOrderService } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { formatRupiah, formatDate } from '../../utils';
import { Order, OrderStatus } from '../../types';
import { AccountSidebar } from '../../components/account/AccountSidebar';

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { addToCart } = useCart();

  // Active status filter
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'processing' | 'delivering' | 'completed' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState('30_days');
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [fsOrders, setFsOrders] = useState<Order[]>([]);

  // Load customer orders from Firestore
  useEffect(() => {
    if (!currentUser?.uid) return;
    let isMounted = true;
    firebaseOrderService.getUserOrders(currentUser.uid).then((orders) => {
      if (isMounted) setFsOrders(orders);
    }).catch((err) => {
      console.warn('Failed to load user orders from Firestore:', err);
    });
    return () => { isMounted = false; };
  }, [currentUser?.uid]);

  const allOrders = useMemo(() => {
    const local = currentUser?.uid ? storeService.getUserOrders(currentUser.uid) : storeService.getOrders();
    const map = new Map<string, Order>();
    fsOrders.forEach((o) => map.set(o.id, o));
    local.forEach((o) => {
      if (!map.has(o.id)) map.set(o.id, o);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [fsOrders, currentUser?.uid]);

  // Filter orders by tab
  const tabCounts = useMemo(() => {
    return {
      all: allOrders.length,
      pending: allOrders.filter((o) => o.paymentStatus === 'pending').length,
      processing: allOrders.filter((o) => o.paymentStatus === 'paid_simulated' && o.orderStatus === 'processing').length,
      delivering: allOrders.filter((o) => o.paymentStatus === 'paid_simulated' && (o.orderStatus === 'delivering' || o.orderStatus === 'ready_for_pickup')).length,
      completed: allOrders.filter((o) => o.orderStatus === 'completed').length,
      cancelled: allOrders.filter((o) => o.paymentStatus === 'cancelled' || o.paymentStatus === 'expired').length,
    };
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    return allOrders.filter((order) => {
      // Tab filter
      if (activeTab === 'pending' && order.paymentStatus !== 'pending') return false;
      if (activeTab === 'processing' && !(order.paymentStatus === 'paid_simulated' && order.orderStatus === 'processing')) return false;
      if (activeTab === 'delivering' && !(order.paymentStatus === 'paid_simulated' && (order.orderStatus === 'delivering' || order.orderStatus === 'ready_for_pickup'))) return false;
      if (activeTab === 'completed' && order.orderStatus !== 'completed') return false;
      if (activeTab === 'cancelled' && !(order.paymentStatus === 'cancelled' || order.paymentStatus === 'expired')) return false;

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNumber = order.orderNumber.toLowerCase().includes(q);
        const matchesItems = order.items.some((item) => 
          item.productNameSnapshot.toLowerCase().includes(q) || 
          item.optionLabelSnapshot.toLowerCase().includes(q)
        );
        if (!matchesNumber && !matchesItems) return false;
      }

      return true;
    });
  }, [allOrders, activeTab, searchQuery]);

  // Pagination (4 per page to match the reference screenshot)
  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleCopyOrderNumber = (orderNumber: string) => {
    navigator.clipboard.writeText(orderNumber);
    setCopiedId(orderNumber);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item) => {
      const liveProduct = storeService.getProductById(item.productId);
      if (liveProduct) {
        const option = liveProduct.saleOptions.find((o) => o.id === item.optionId) || liveProduct.saleOptions[0];
        addToCart(liveProduct, option, item.quantity);
      }
    });
    setActionNotice(`Barang dari pesanan ${order.orderNumber} berhasil ditambahkan ke keranjang belanja!`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleCancelOrder = (orderId: string) => {
    const res = storeService.cancelOrder(orderId, 'Dibatalkan oleh pembeli di Riwayat Pesanan', 'Pembeli');
    if (res.success) {
      setActionNotice('Pesanan berhasil dibatalkan dan stok telah dilepaskan.');
      setTimeout(() => setActionNotice(null), 3500);
    }
  };

  const getProductIcon = (name: string, idx: number) => {
    const lower = name.toLowerCase();
    if (lower.includes('kopi') || lower.includes('teh') || lower.includes('minum')) return <Coffee className="w-4 h-4 text-amber-700 dark:text-amber-400" />;
    if (lower.includes('telur')) return <Egg className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    if (lower.includes('minyak') || lower.includes('kecap') || lower.includes('krimer') || lower.includes('susu')) return <Droplet className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    if (lower.includes('beras') || lower.includes('terigu') || lower.includes('tepung') || lower.includes('roti')) return <Wheat className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    return <Package className="w-4 h-4 text-stone-600 dark:text-stone-300" />;
  };

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link to="/akun/profil" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Akun Saya
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Riwayat Pesanan
        </span>
      </nav>

      {/* Header with Guarantee Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Riwayat Pesanan
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Lihat dan lacak semua belanjaanmu di Warung Pojok
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold self-start sm:self-auto shadow-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Garansi Pasti Sampai & Sembako Segar</span>
        </div>
      </div>

      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-700 text-white text-xs font-medium flex items-center justify-between shadow-md wp-fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>{actionNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-emerald-200 hover:text-white font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Account Sidebar */}
        <div className="lg:col-span-4">
          <AccountSidebar orderCount={allOrders.length} />
        </div>

        {/* Right Column: Order List & Controls */}
        <div className="lg:col-span-8 space-y-5">
          
          {/* Status Tabs Bar */}
          <div className="bg-white dark:bg-[#15201d] rounded-2xl p-1.5 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-center gap-1 overflow-x-auto text-xs no-scrollbar wp-theme-surface">
            {[
              { id: 'all', label: `Semua (${tabCounts.all})` },
              { id: 'pending', label: 'Menunggu Pembayaran', count: tabCounts.pending },
              { id: 'processing', label: 'Diproses', count: tabCounts.processing },
              { id: 'delivering', label: 'Dikirim', count: tabCounts.delivering },
              { id: 'completed', label: 'Selesai', count: tabCounts.completed },
              { id: 'cancelled', label: 'Dibatalkan', count: tabCounts.cancelled },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setCurrentPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 wp-btn ${
                    isActive
                      ? 'bg-emerald-800 dark:bg-emerald-700 text-white shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && !tab.label.includes('(') && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Bar & Date Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari no. pesanan atau nama produk..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 shadow-xs placeholder-stone-400"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-stone-500 whitespace-nowrap hidden sm:inline">
                Rentang Waktu:
              </span>
              <div className="relative">
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="appearance-none pl-3.5 pr-8 py-2.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 text-xs font-semibold text-stone-800 dark:text-stone-200 focus:outline-none focus:border-emerald-600 shadow-xs cursor-pointer"
                >
                  <option value="30_days">30 Hari Terakhir</option>
                  <option value="60_days">60 Hari Terakhir</option>
                  <option value="this_year">Tahun 2026</option>
                  <option value="all">Semua Waktu</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Order Cards List */}
          {paginatedOrders.length === 0 ? (
            <div className="bg-white dark:bg-[#15201d] rounded-3xl p-10 text-center border border-dashed border-stone-300 dark:border-stone-800 space-y-4">
              <div className="w-16 h-16 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-400 flex items-center justify-center mx-auto">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
                Tidak ada pesanan ditemukan
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Tidak ada pesanan yang sesuai dengan filter atau kata kunci pencarian Anda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition-colors"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedOrders.map((order) => {
                const isPending = order.paymentStatus === 'pending';
                const isDelivering = order.orderStatus === 'delivering' || order.orderStatus === 'ready_for_pickup';
                const isProcessing = order.orderStatus === 'processing' && order.paymentStatus === 'paid_simulated';
                const isCompleted = order.orderStatus === 'completed';
                const isCancelled = order.paymentStatus === 'cancelled' || order.paymentStatus === 'expired';

                // Display items text preview
                const firstItems = order.items.slice(0, 3);
                const itemsSummary = firstItems
                  .map((it) => `${it.productNameSnapshot} (${it.optionLabelSnapshot}) x${it.quantity}`)
                  .join(', ');
                const remainingCount = order.items.length - firstItems.length;

                return (
                  <div
                    key={order.id}
                    className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 wp-theme-surface hover:border-emerald-200 dark:hover:border-emerald-900"
                  >
                    {/* Top Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center shrink-0">
                          {isDelivering ? (
                            <Truck className="w-5 h-5 text-amber-600" />
                          ) : isPending ? (
                            <Clock className="w-5 h-5 text-amber-600" />
                          ) : isCompleted ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : isProcessing ? (
                            <RotateCcw className="w-5 h-5 text-blue-600 animate-spin" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-500" />
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100 font-mono tracking-tight">
                              {order.orderNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyOrderNumber(order.orderNumber)}
                              title="Salin Nomor Pesanan"
                              className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors p-1"
                            >
                              {copiedId === order.orderNumber ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <p className="text-[11px] text-stone-400">
                            {formatDate(order.createdAt)}
                          </p>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div>
                        {isPending && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 text-amber-800 dark:text-amber-300 text-xs font-bold">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                            <span>Menunggu Pembayaran</span>
                          </span>
                        )}
                        {isDelivering && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 text-amber-900 dark:text-amber-200 text-xs font-bold">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            <span>
                              {order.fulfillmentType === 'pickup' ? 'Siap Diambil di Warung' : 'Dikirim (Dalam Perjalanan)'}
                            </span>
                          </span>
                        )}
                        {isProcessing && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 text-blue-800 dark:text-blue-300 text-xs font-bold">
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                            <span>Diproses (Sedang Dikemas WarungPojok)</span>
                          </span>
                        )}
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300/80 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Selesai Diterima</span>
                          </span>
                        )}
                        {isCancelled && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-300/80 text-red-800 dark:text-red-300 text-xs font-bold">
                            <XCircle className="w-3.5 h-3.5 text-red-500" />
                            <span>{order.paymentStatus === 'expired' ? 'Kedaluwarsa (15 Mnt)' : 'Dibatalkan'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Expiration / VA Warning Banner for Pending Orders */}
                    {isPending && (
                      <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>
                            Selesaikan pembayaran sebelum batas waktu untuk memastikan stok tersimpan.
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/60 font-bold text-amber-900 dark:text-amber-200 text-[11px] self-start sm:self-auto shrink-0">
                          {order.paymentMethod.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      </div>
                    )}

                    {/* Items Preview Row */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      
                      {/* Left: Product Icons & Summary */}
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Mini item icon tiles */}
                        <div className="flex items-center -space-x-1 shrink-0">
                          {order.items.slice(0, 3).map((item, idx) => (
                            <div
                              key={idx}
                              title={item.productNameSnapshot}
                              className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-stone-800 border-2 border-white dark:border-[#15201d] flex items-center justify-center shadow-xs"
                            >
                              {getProductIcon(item.productNameSnapshot, idx)}
                            </div>
                          ))}
                          {remainingCount > 0 && (
                            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border-2 border-white dark:border-[#15201d] flex items-center justify-center text-[11px] font-bold text-emerald-800 dark:text-emerald-300 shadow-xs">
                              +{remainingCount}
                            </div>
                          )}
                        </div>

                        {/* Summary Texts */}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 line-clamp-1">
                            {itemsSummary}
                          </p>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                            {order.fulfillmentType === 'delivery' 
                              ? `Antar ke Rumah ${order.deliveryAddress ? `(${order.deliveryAddress.slice(0, 28)}...)` : ''}` 
                              : 'Ambil di Warung Pojok (Self Pick-up)'}
                          </p>

                          {/* Fulfillment and Method Badges */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span className="px-2.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-[10px] font-semibold">
                              {order.fulfillmentType === 'delivery' ? 'Antar ke Rumah (Kurir Warung)' : 'Ambil Sendiri di Warung'}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-[10px] font-semibold">
                              Metode: {order.paymentMethod.replace(/_/g, ' ').toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Total Price */}
                      <div className="md:text-right shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-stone-100 dark:border-stone-800">
                        <span className="text-[11px] text-stone-500 block">
                          {isPending ? 'Total Tagihan' : isCompleted ? 'Total Selesai' : 'Total Belanja'}
                        </span>
                        <span className="font-black text-base sm:text-lg text-emerald-800 dark:text-emerald-400 tabular-nums">
                          {formatRupiah(order.grandTotal)}
                        </span>
                      </div>

                    </div>

                    {/* Bottom Action Buttons Row */}
                    <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-end gap-2.5">
                      {/* Contextual Buttons matching reference screenshot */}
                      {isPending && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            className="px-4 py-2 rounded-xl text-stone-500 dark:text-stone-400 hover:text-red-600 text-xs font-semibold transition-colors"
                          >
                            Batalkan
                          </button>
                          <Link
                            to={`/pembayaran/${order.id}`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors shadow-xs"
                          >
                            Lihat Detail
                          </Link>
                          <Link
                            to={`/pembayaran/${order.id}`}
                            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Bayar Sekarang</span>
                          </Link>
                        </>
                      )}

                      {isDelivering && (
                        <>
                          <Link
                            to={`/pembayaran/${order.id}`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors shadow-xs"
                          >
                            Lihat Detail
                          </Link>
                          <Link
                            to={`/pesanan/${order.id}/lacak`}
                            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Lacak Pesanan</span>
                          </Link>
                        </>
                      )}

                      {isProcessing && (
                        <>
                          <Link
                            to={`/pesanan/${order.id}/lacak`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors shadow-xs"
                          >
                            Lacak Pesanan
                          </Link>
                          <Link
                            to={`/pembayaran/${order.id}`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors shadow-xs"
                          >
                            Lihat Detail
                          </Link>
                        </>
                      )}

                      {isCompleted && (
                        <>
                          <Link
                            to={`/pembayaran/${order.id}`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors shadow-xs"
                          >
                            Lihat Detail
                          </Link>
                          <Link
                            to={`/pesanan/${order.id}/ulasan`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-amber-700 dark:text-amber-400 text-xs font-bold hover:bg-amber-50 dark:hover:bg-stone-700 transition-colors shadow-xs flex items-center gap-1"
                          >
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            <span>Beri Ulasan</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleReorder(order)}
                            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Beli Lagi</span>
                          </button>
                        </>
                      )}

                      {isCancelled && (
                        <>
                          <Link
                            to={`/pembayaran/${order.id}`}
                            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors shadow-xs"
                          >
                            Lihat Detail
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleReorder(order)}
                            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Pesan Ulang</span>
                          </button>
                        </>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {filteredOrders.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 text-xs text-stone-500">
              <p>
                Menampilkan <strong className="text-stone-800 dark:text-stone-200">{paginatedOrders.length}</strong> dari <strong className="text-stone-800 dark:text-stone-200">{filteredOrders.length}</strong> total pesanan sembako
              </p>

              <div className="flex items-center gap-1 self-center">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 disabled:opacity-40 text-stone-700 dark:text-stone-300 font-semibold hover:bg-stone-50 dark:hover:bg-stone-700 wp-btn"
                >
                  Sebelumnya
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-xl font-bold wp-btn ${
                      currentPage === page
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 disabled:opacity-40 text-stone-700 dark:text-stone-300 font-semibold hover:bg-stone-50 dark:hover:bg-stone-700 wp-btn"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}

          {/* Empty State Showcase Card matching bottom of reference screenshot */}
          <div className="mt-8 p-8 rounded-3xl bg-stone-50/70 dark:bg-stone-900/50 border border-dashed border-stone-300 dark:border-stone-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 flex items-center justify-center mx-auto shadow-xs">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h4 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Contoh Tampilan Jika Belum Ada Pesanan
            </h4>
            <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
              Dapur masih kosong? Yuk pesan sembako segar, bumbu dapur, dan minyak goreng hari ini! Diantar langsung oleh kurir ramah tetangga.
            </p>
            <div className="pt-1">
              <Link
                to="/produk"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors shadow-xs"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Mulai Belanja Sekarang</span>
              </Link>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
