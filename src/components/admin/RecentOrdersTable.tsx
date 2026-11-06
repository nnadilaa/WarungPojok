import React from 'react';
import { Link } from 'react-router-dom';
import { Order, OrderStatus, PaymentStatus } from '../../types';
import { formatRupiah, formatDate } from '../../utils';
import { ShoppingBag, ChevronRight, Eye } from 'lucide-react';

interface RecentOrdersTableProps {
  orders: Order[];
}

export const RecentOrdersTable: React.FC<RecentOrdersTableProps> = ({ orders }) => {
  const getPaymentBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'paid_simulated':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Lunas Simulasi
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Menunggu Bayar
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Dibatalkan
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300">
            <span className="w-1.5 h-1.5 rounded-full bg-stone-500" />
            Kedaluwarsa
          </span>
        );
    }
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'awaiting_confirmation':
        return (
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300">
            Menunggu Konfirmasi
          </span>
        );
      case 'processing':
        return (
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
            Sedang Disiapkan
          </span>
        );
      case 'ready_for_pickup':
        return (
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
            Siap Diambil
          </span>
        );
      case 'delivering':
        return (
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
            Sedang Diantar
          </span>
        );
      case 'completed':
        return (
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            Selesai
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400">
            Batal
          </span>
        );
    }
  };

  return (
    <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800/80">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
              Pesanan Terbaru
            </h3>
            <p className="text-[11px] text-stone-400">
              Transaksi belanja sembako teranyar dari warga
            </p>
          </div>
        </div>
        <Link
          to="/admin/pesanan"
          className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
        >
          <span>Kelola Semua</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {orders.length === 0 ? (
        <p className="text-xs text-stone-400 py-8 text-center">
          Belum ada pesanan yang masuk ke toko.
        </p>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-stone-100 dark:border-stone-800/80 text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                  <th className="pb-3 font-bold">No. Pesanan</th>
                  <th className="pb-3 font-bold">Pelanggan</th>
                  <th className="pb-3 font-bold">Tanggal</th>
                  <th className="pb-3 font-bold">Total</th>
                  <th className="pb-3 font-bold">Pembayaran</th>
                  <th className="pb-3 font-bold">Status Pesanan</th>
                  <th className="pb-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/60">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50/70 dark:hover:bg-stone-800/40 transition-colors">
                    <td className="py-3 font-black text-stone-900 dark:text-stone-100">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 text-stone-700 dark:text-stone-300 font-semibold truncate max-w-[140px]">
                      {order.customerSnapshot.name}
                    </td>
                    <td className="py-3 text-stone-400 text-[11px]">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3 font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                      {formatRupiah(order.grandTotal)}
                    </td>
                    <td className="py-3">
                      {getPaymentBadge(order.paymentStatus)}
                    </td>
                    <td className="py-3">
                      {getOrderStatusBadge(order.orderStatus)}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/admin/pesanan`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-stone-100 hover:bg-emerald-700 hover:text-white dark:bg-stone-800 dark:hover:bg-emerald-600 text-stone-700 dark:text-stone-300 text-[11px] font-bold transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Detail</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800/80 text-xs">
            {orders.map((order) => (
              <div key={order.id} className="py-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black text-stone-900 dark:text-stone-100">
                    {order.orderNumber}
                  </span>
                  <span className="font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                    {formatRupiah(order.grandTotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-stone-500">
                  <span>{order.customerSnapshot.name}</span>
                  <span>{formatDate(order.createdAt)}</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {getPaymentBadge(order.paymentStatus)}
                    {getOrderStatusBadge(order.orderStatus)}
                  </div>
                  <Link
                    to="/admin/pesanan"
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    Detail →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
