import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  PackageCheck, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ChevronRight, 
  ShoppingBag, 
  Receipt,
  Truck,
  Store,
  Sparkles
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { useAuth } from '../../contexts/AuthContext';
import { formatRupiah, formatDate } from '../../utils';
import { Order } from '../../types';

export const OrdersPage: React.FC = () => {
  const { currentUser, isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'cancelled'>('all');

  const allOrders = storeService.getOrders();
  // Filter for this user if authenticated, or show all for convenient demo showcase
  const userOrders = isAuthenticated && currentUser
    ? allOrders.filter((o) => o.customerUid === currentUser.uid || currentUser.role === 'admin')
    : allOrders;

  const filtered = userOrders.filter((o) => {
    if (filter === 'pending') return o.paymentStatus === 'pending';
    if (filter === 'paid') return o.paymentStatus === 'paid_simulated';
    if (filter === 'cancelled') return o.paymentStatus === 'cancelled' || o.paymentStatus === 'expired';
    return true;
  });

  return (
    <div className="space-y-6 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Riwayat Pesanan Saya
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Riwayat Pesanan Sembako
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Lacak status persiapan, pembayaran simulasi, dan pengantaran belanjaan dapur Anda.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-stone-100 dark:bg-stone-800 text-xs self-start sm:self-auto">
          {[
            { id: 'all', label: 'Semua Pesanan' },
            { id: 'pending', label: 'Menunggu Bayar' },
            { id: 'paid', label: 'Lunas (Simulasi)' },
            { id: 'cancelled', label: 'Batal / Kedaluwarsa' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-12 text-center border border-stone-200/90 dark:border-stone-800 space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 flex items-center justify-center mx-auto">
            <PackageCheck className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
            Belum Ada Riwayat Pesanan
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
            Anda belum pernah membuat pesanan sembako atau tidak ada transaksi pada filter ini.
          </p>
          <Link
            to="/produk"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-800 text-white rounded-full text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-sm"
          >
            <span>Mulai Belanja Sekarang</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const isPending = order.paymentStatus === 'pending';
            const isPaid = order.paymentStatus === 'paid_simulated';
            const isCancelled = order.paymentStatus === 'cancelled' || order.paymentStatus === 'expired';

            return (
              <div
                key={order.id}
                className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 transition-colors"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100 font-mono">
                          {order.orderNumber}
                        </span>
                        <span className="text-[11px] text-stone-400">• {formatDate(order.createdAt)}</span>
                      </div>
                      <p className="text-xs text-stone-500">
                        Penerima: <strong>{order.customerSnapshot.name}</strong> • {order.fulfillmentType === 'delivery' ? 'Antar Kilat ke Rumah' : 'Ambil Sendiri di Warung'}
                      </p>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {isPending && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 text-amber-800 dark:text-amber-300 text-xs font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Menunggu Pembayaran</span>
                      </span>
                    )}
                    {isPaid && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Lunas Simulasi ({order.orderStatus === 'completed' ? 'Selesai' : 'Sedang Diproses'})</span>
                      </span>
                    )}
                    {isCancelled && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-300 text-red-800 dark:text-red-300 text-xs font-bold">
                        <XCircle className="w-3.5 h-3.5 text-red-600" />
                        <span>{order.paymentStatus === 'expired' ? 'Kedaluwarsa (15 Mnt)' : 'Dibatalkan'}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Items Summary */}
                <div className="space-y-1.5 text-xs">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-stone-700 dark:text-stone-300 py-1">
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-bold text-emerald-700">{item.quantity}x</span>
                        <span className="truncate">{item.productNameSnapshot}</span>
                        <span className="text-stone-400 text-[11px]">({item.optionLabelSnapshot})</span>
                      </div>
                      <span className="font-semibold tabular-nums shrink-0">
                        {formatRupiah(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total & Action */}
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-stone-500">Total Tagihan:</span>
                    <span className="font-black text-base text-emerald-800 dark:text-emerald-400 tabular-nums">
                      {formatRupiah(order.grandTotal)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/pembayaran/${order.id}`}
                      className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs"
                    >
                      <span>Lihat Rincian & Lacak Status</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
