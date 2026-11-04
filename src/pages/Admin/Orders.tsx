import React, { useState } from 'react';
import { 
  ShoppingBag, 
  Search, 
  CheckCircle2, 
  Clock, 
  Truck, 
  Package, 
  X, 
  Eye, 
  Filter,
  Check
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { Order, OrderStatus } from '../../types';
import { formatRupiah, formatDate } from '../../utils';

export const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>(() => storeService.getOrders());
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  const refreshOrders = () => {
    setOrders(storeService.getOrders());
    if (viewingOrder) {
      setViewingOrder(storeService.getOrderById(viewingOrder.id) || null);
    }
  };

  const handleUpdateStatus = (orderId: string, newStatus: OrderStatus) => {
    storeService.updateOrderStatus(orderId, newStatus);
    refreshOrders();
  };

  const filtered = orders.filter((o) => {
    const matchStatus = selectedStatus === 'all' || o.orderStatus === selectedStatus;
    const matchQ = 
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) || 
      o.customerSnapshot.name.toLowerCase().includes(search.toLowerCase()) ||
      o.customerSnapshot.phone.includes(search);
    return matchStatus && matchQ;
  });

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'awaiting_confirmation':
        return <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">Menunggu Konfirmasi</span>;
      case 'processing':
        return <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">Sedang Disiapkan</span>;
      case 'ready_for_pickup':
        return <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">Siap Diambil</span>;
      case 'delivering':
        return <span className="px-2.5 py-1 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-bold">Sedang Diantar Kurir</span>;
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Pesanan Selesai</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 text-[10px] font-bold">Dibatalkan</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Manajemen Pesanan Pembeli
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Pantau status pemenuhan belanjaan, konfirmasi pesanan masuk, dan perbarui proses pengantaran kurir.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative text-xs">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor pesanan, nama pembeli, atau telepon..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#15201d] text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#15201d] text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none"
        >
          <option value="all">Semua Status Operasional</option>
          <option value="awaiting_confirmation">Menunggu Konfirmasi</option>
          <option value="processing">Sedang Disiapkan</option>
          <option value="delivering">Sedang Diantar</option>
          <option value="ready_for_pickup">Siap Diambil</option>
          <option value="completed">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">No. Order</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Pemesan</th>
                <th className="py-3 px-4">Layanan</th>
                <th className="py-3 px-4">Pembayaran</th>
                <th className="py-3 px-4">Status Pemenuhan</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-400">
                    Tidak ada pesanan yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-stone-900 dark:text-stone-100">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4 text-stone-500 whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-stone-900 dark:text-stone-100 block">
                        {order.customerSnapshot.name}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {order.customerSnapshot.phone}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-stone-700 dark:text-stone-300">
                        {order.fulfillmentType === 'delivery' ? 'Antar Kurir' : 'Ambil Toko'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        order.paymentStatus === 'paid_simulated'
                          ? 'bg-emerald-100 text-emerald-800'
                          : order.paymentStatus === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-200 text-stone-700'
                      }`}>
                        {order.paymentStatus === 'paid_simulated' ? 'Lunas Demo' : order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getOrderStatusBadge(order.orderStatus)}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                      {formatRupiah(order.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(order)}
                        className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950 font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Kelola</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 rounded-3xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200 dark:border-stone-800 space-y-5 text-xs">
            
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <div>
                <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                  Pesanan #{viewingOrder.orderNumber}
                </h3>
                <span className="text-stone-400 text-[11px]">
                  Dibuat: {formatDate(viewingOrder.createdAt)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="p-1 text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Address Details */}
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 space-y-2">
              <div className="flex justify-between">
                <span className="text-stone-500">Nama Pemesan:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">{viewingOrder.customerSnapshot.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">WhatsApp:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">{viewingOrder.customerSnapshot.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Metode Pemenuhan:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">
                  {viewingOrder.fulfillmentType === 'delivery' ? 'Diantar Kurir Warung' : 'Ambil Sendiri di Warung'}
                </span>
              </div>
              {viewingOrder.deliveryAddress && (
                <div className="flex justify-between items-start pt-1 border-t border-stone-200 dark:border-stone-700">
                  <span className="text-stone-500">Alamat:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100 max-w-xs text-right">
                    {viewingOrder.deliveryAddress}
                  </span>
                </div>
              )}
              {viewingOrder.customerNote && (
                <div className="flex justify-between items-start pt-1 border-t border-stone-200 dark:border-stone-700">
                  <span className="text-stone-500">Catatan Khusus:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 italic max-w-xs text-right">
                    "{viewingOrder.customerNote}"
                  </span>
                </div>
              )}
            </div>

            {/* Items */}
            <div className="space-y-2">
              <h4 className="font-bold text-stone-900 dark:text-stone-100">Daftar Barang Belanja:</h4>
              <div className="divide-y divide-stone-100 dark:divide-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden p-2">
                {viewingOrder.items.map((item, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">{item.productNameSnapshot}</span>
                      <span className="text-[11px] text-stone-400 block">
                        {item.quantity}x {item.optionLabelSnapshot} (Modal Snapshot: {formatRupiah(item.costPerBaseUnitSnapshot)}/base)
                      </span>
                    </div>
                    <span className="font-bold text-stone-900 dark:text-stone-100 num-tabular">
                      {formatRupiah(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Operational Workflow Action Buttons */}
            <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-3">
              <label className="font-bold text-stone-900 dark:text-stone-100 block">
                Ubah Status Pemenuhan Operasional:
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(viewingOrder.id, 'processing')}
                  className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                    viewingOrder.orderStatus === 'processing'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  Sedang Disiapkan
                </button>

                {viewingOrder.fulfillmentType === 'delivery' ? (
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(viewingOrder.id, 'delivering')}
                    className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                      viewingOrder.orderStatus === 'delivering'
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Sedang Diantar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(viewingOrder.id, 'ready_for_pickup')}
                    className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                      viewingOrder.orderStatus === 'ready_for_pickup'
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    Siap Diambil
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleUpdateStatus(viewingOrder.id, 'completed')}
                  className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                    viewingOrder.orderStatus === 'completed'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  Pesanan Selesai
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
