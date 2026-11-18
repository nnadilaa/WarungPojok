import React, { useState, useEffect } from 'react';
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
  Check,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Info,
  UserCheck
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { firebaseOrderService } from '../../services/firebase/orderService';
import { 
  firebaseOrderVerificationService, 
  OrderVerificationResult 
} from '../../services/firebase/orderVerificationService';
import { Order, OrderStatus } from '../../types';
import { formatRupiah, formatDate } from '../../utils';
import { TableRowSkeleton } from '../../components/common/Skeleton';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';

export const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedVerification, setSelectedVerification] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [modalOrder, setModalOrder] = useState<Order | null>(null);
  const [auditResult, setAuditResult] = useState<OrderVerificationResult | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>('');
  const [showRejectForm, setShowRejectForm] = useState<boolean>(false);

  const { shouldRender: shouldRenderModal, isClosing: isModalClosing } = useAnimatedPresence(!!viewingOrder, 190);

  useEffect(() => {
    if (viewingOrder) {
      setModalOrder(viewingOrder);
    }
  }, [viewingOrder]);

  useEffect(() => {
    if (!viewingOrder) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !actionLoading) setViewingOrder(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingOrder, actionLoading]);

  // Load orders from Firestore
  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const liveOrders = await firebaseOrderService.getAllOrdersForAdmin();
      if (liveOrders.length > 0) {
        setOrders(liveOrders);
      } else {
        // Fallback to local storeService if Firestore orders collection is still empty
        setOrders(storeService.getOrders());
      }
    } catch (err) {
      console.warn('Fallback to local orders on fetch error:', err);
      setOrders(storeService.getOrders());
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // Whenever an order is opened for viewing, trigger independent revalidation
  useEffect(() => {
    if (viewingOrder) {
      setIsAuditing(true);
      setShowRejectForm(false);
      setRejectionReasonInput('');
      setActionFeedback(null);

      firebaseOrderVerificationService
        .revalidateOrder(viewingOrder)
        .then((result) => {
          setAuditResult(result);
        })
        .catch((err) => {
          console.error('Audit failed:', err);
        })
        .finally(() => {
          setIsAuditing(false);
        });
    } else {
      setAuditResult(null);
    }
  }, [viewingOrder]);

  const handleVerifyOrder = async () => {
    if (!viewingOrder) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      await firebaseOrderVerificationService.verifyOrder(
        viewingOrder.id,
        'Diverifikasi secara sah oleh Admin Warung Pojok'
      );
      setActionFeedback({
        type: 'success',
        message: 'Pesanan berhasil diverifikasi secara sah oleh Admin!',
      });
      // Refresh order list and current view
      await loadOrders();
      const updated = await firebaseOrderService.getOrderById(viewingOrder.id);
      if (updated) {
        setViewingOrder(updated);
      }
    } catch (err: any) {
      setActionFeedback({
        type: 'error',
        message: err.message || 'Gagal memverifikasi pesanan.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectOrder = async () => {
    if (!viewingOrder || !rejectionReasonInput.trim()) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      await firebaseOrderVerificationService.rejectOrder(
        viewingOrder.id,
        rejectionReasonInput.trim()
      );
      setActionFeedback({
        type: 'success',
        message: 'Pesanan berhasil ditolak secara administratif.',
      });
      await loadOrders();
      const updated = await firebaseOrderService.getOrderById(viewingOrder.id);
      if (updated) {
        setViewingOrder(updated);
      }
    } catch (err: any) {
      setActionFeedback({
        type: 'error',
        message: err.message || 'Gagal menolak pesanan.',
      });
    } finally {
      setActionLoading(false);
      setShowRejectForm(false);
    }
  };

  const handleUpdateStatus = (orderId: string, newStatus: OrderStatus) => {
    storeService.updateOrderStatus(orderId, newStatus);
    loadOrders();
    if (viewingOrder && viewingOrder.id === orderId) {
      setViewingOrder({ ...viewingOrder, orderStatus: newStatus });
    }
  };

  const filtered = orders.filter((o) => {
    const matchStatus = selectedStatus === 'all' || o.orderStatus === selectedStatus;
    const matchVerification = 
      selectedVerification === 'all' || 
      (selectedVerification === 'unverified' && (!o.financialVerificationStatus || o.financialVerificationStatus === 'unverified')) ||
      o.financialVerificationStatus === selectedVerification;
    const matchQ = 
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) || 
      o.customerSnapshot.name.toLowerCase().includes(search.toLowerCase()) ||
      o.customerSnapshot.phone.includes(search);
    return matchStatus && matchVerification && matchQ;
  });

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'awaiting_confirmation':
        return <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">Menunggu Konfirmasi</span>;
      case 'processing':
        return <span className="px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-[10px] font-bold">Sedang Disiapkan</span>;
      case 'ready_for_pickup':
        return <span className="px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-[10px] font-bold">Siap Diambil</span>;
      case 'delivering':
        return <span className="px-2.5 py-1 rounded-full bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 text-[10px] font-bold">Sedang Diantar Kurir</span>;
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">Pesanan Selesai</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 text-[10px] font-bold">Dibatalkan</span>;
    }
  };

  const getVerificationStatusBadge = (verificationStatus?: string) => {
    if (verificationStatus === 'verified_by_admin') {
      return (
        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold inline-flex items-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          <span>Terverifikasi Sah Admin</span>
        </span>
      );
    }
    if (verificationStatus === 'rejected') {
      return (
        <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 text-[10px] font-extrabold inline-flex items-center gap-1">
          <XCircle className="w-3 h-3" />
          <span>Ditolak Admin</span>
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold inline-flex items-center gap-1">
        <Clock className="w-3 h-3" />
        <span>Menunggu Verifikasi</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Title & Refresh Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
            Manajemen & Verifikasi Pesanan Pembeli
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Audit independen seluruh item pesanan terhadap katalog Firestore terkini sebelum menyetujui transaksi simulasi.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#15201d] text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 wp-btn shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Segarkan Data</span>
        </button>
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

        {/* Filter Verifikasi Finansial */}
        <select
          value={selectedVerification}
          onChange={(e) => setSelectedVerification(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#15201d] text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none"
        >
          <option value="all">Semua Status Verifikasi</option>
          <option value="unverified">Menunggu Verifikasi Admin</option>
          <option value="verified_by_admin">Terverifikasi Sah Admin</option>
          <option value="rejected">Ditolak Admin</option>
        </select>

        {/* Filter Status Operasional */}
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
                <th className="py-3 px-4">Verifikasi Finansial</th>
                <th className="py-3 px-4">Status Pemenuhan</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
              {isLoading ? (
                <TableRowSkeleton columns={9} rows={5} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-stone-400">
                    Tidak ada pesanan yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4 text-stone-500 whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-stone-900 dark:text-stone-100 block whitespace-nowrap">
                        {order.customerSnapshot.name}
                      </span>
                      <span className="text-[11px] text-stone-400 block whitespace-nowrap">
                        {order.customerSnapshot.phone}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-stone-700 dark:text-stone-300">
                        {order.fulfillmentType === 'delivery' ? 'Antar Kurir' : 'Ambil Toko'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        order.paymentStatus === 'paid_simulated'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : order.paymentStatus === 'pending'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                      }`}>
                        {order.paymentStatus === 'paid_simulated' ? 'Lunas Demo' : order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getVerificationStatusBadge(order.financialVerificationStatus)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getOrderStatusBadge(order.orderStatus)}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-stone-900 dark:text-stone-100 num-tabular whitespace-nowrap">
                      {formatRupiah(order.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(order)}
                        className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950 font-bold inline-flex items-center gap-1 wp-btn"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Audit & Kelola</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal with Independent Revalidation Panel */}
      {shouldRenderModal && modalOrder && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !actionLoading && !isModalClosing && setViewingOrder(null)}
          className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto ${
            isModalClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white dark:bg-[#121b19] max-w-3xl w-full rounded-3xl p-6 shadow-2xl border border-stone-200 dark:border-stone-800 space-y-6 text-xs max-h-[90vh] overflow-y-auto my-auto wp-theme-surface ${
              isModalClosing ? 'wp-modal-exit' : 'wp-modal-enter'
            }`}
          >
            
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-stone-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                    Pesanan #{modalOrder.orderNumber}
                  </h3>
                  {getVerificationStatusBadge(modalOrder.financialVerificationStatus)}
                </div>
                <span className="text-stone-400 text-[11px]">
                  Dibuat: {formatDate(modalOrder.createdAt)} • Kadaluwarsa: {formatDate(modalOrder.expiresAt)}
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup modal pesanan"
                onClick={() => setViewingOrder(null)}
                className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Academic Notice Banner */}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                <strong>Simulasi PKL:</strong> Verifikasi transaksi ini murni simulasi akademis demonstrasi sistem informasi UMKM Warung Pojok. Sistem tidak memproses uang sungguhan.
              </p>
            </div>

            {/* Action Feedback Banner */}
            {actionFeedback && (
              <div className={`p-3 rounded-xl border flex items-center gap-2 ${
                actionFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 text-red-800 dark:text-red-300'
              }`}>
                {actionFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span className="text-xs font-semibold">{actionFeedback.message}</span>
              </div>
            )}

            {/* Customer & Address Details */}
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 space-y-2">
              <div className="flex justify-between">
                <span className="text-stone-500">Nama Pemesan:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">{modalOrder.customerSnapshot.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Email & Telepon:</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  {modalOrder.customerSnapshot.email} • {modalOrder.customerSnapshot.phone}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Metode Pemenuhan:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">
                  {modalOrder.fulfillmentType === 'delivery' ? 'Diantar Kurir Warung' : 'Ambil Sendiri di Warung'}
                </span>
              </div>
              {modalOrder.deliveryAddress && (
                <div className="flex justify-between items-start pt-1 border-t border-stone-200 dark:border-stone-700">
                  <span className="text-stone-500">Alamat Antar:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100 max-w-sm text-right">
                    {modalOrder.deliveryAddress}
                  </span>
                </div>
              )}
              {modalOrder.customerNote && (
                <div className="flex justify-between items-start pt-1 border-t border-stone-200 dark:border-stone-700">
                  <span className="text-stone-500">Catatan Khusus:</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 italic max-w-sm text-right">
                    "{modalOrder.customerNote}"
                  </span>
                </div>
              )}
              {modalOrder.adminNote && (
                <div className="flex justify-between items-start pt-1 border-t border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300">
                  <span className="font-bold text-stone-500">Catatan Admin:</span>
                  <span className="font-medium max-w-sm text-right">{modalOrder.adminNote}</span>
                </div>
              )}
            </div>

            {/* ================================================================= */}
            {/* HASIL PEMERIKSAAN INTEGRITAS PESANAN (INDEPENDENT REVALIDATION) */}
            {/* ================================================================= */}
            <div className="p-4 rounded-2xl border bg-stone-50/50 dark:bg-stone-900/60 border-stone-200 dark:border-stone-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-black text-stone-900 dark:text-stone-100 uppercase tracking-wider text-[11px]">
                    Hasil Pemeriksaan Integritas Pesanan (Audit Independen)
                  </h4>
                </div>
                {isAuditing ? (
                  <span className="text-stone-400 text-[10px] inline-flex items-center gap-1">
                    <RefreshCw className="w-3 h-3 animate-spin" /> Memeriksa katalog...
                  </span>
                ) : auditResult ? (
                  <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase ${
                    auditResult.overallStatus === 'VALID'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                      : auditResult.overallStatus === 'UNVERIFIABLE'
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                      : 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700'
                  }`}>
                    Status Audit: {auditResult.overallStatus}
                  </span>
                ) : null}
              </div>

              {/* Audit Findings / Reasons */}
              {auditResult && auditResult.reasons.length > 0 ? (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 space-y-1.5">
                  <div className="font-bold text-red-800 dark:text-red-300 text-[11px] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Ditemukan Ketidaksesuaian Transaksi ({auditResult.reasons.length}):</span>
                  </div>
                  <ul className="list-disc list-inside text-[11px] text-red-700 dark:text-red-300 space-y-0.5">
                    {auditResult.reasons.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : auditResult && auditResult.overallStatus === 'VALID' ? (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-semibold">
                    Seluruh item cocok dengan katalog resmi Firestore. Perhitungan subtotal, biaya, dan grand total 100% konsisten.
                  </span>
                </div>
              ) : null}

              {/* Items Breakdown Table */}
              {auditResult && (
                <div className="border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden">
                  <table className="w-full text-[11px]">
                    <thead className="bg-stone-100 dark:bg-stone-800/80 text-stone-500 font-bold border-b border-stone-200 dark:border-stone-700">
                      <tr>
                        <th className="py-2 px-3 text-left">Item / Opsi</th>
                        <th className="py-2 px-3 text-center">Qty x Satuan</th>
                        <th className="py-2 px-3 text-right">Harga Snapshot</th>
                        <th className="py-2 px-3 text-right">Harga Resmi</th>
                        <th className="py-2 px-3 text-center">Status Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {auditResult.itemsAnalysis.map((it, idx) => (
                        <tr key={idx} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                          <td className="py-2 px-3">
                            <span className="font-semibold text-stone-900 dark:text-stone-100 block">
                              {it.snapshotName}
                            </span>
                            <span className="text-[10px] text-stone-400">
                              {it.snapshotOptionLabel}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center num-tabular">
                            {it.quantity}x (base: {it.snapshotBaseQty})
                          </td>
                          <td className="py-2 px-3 text-right num-tabular text-stone-600 dark:text-stone-300">
                            {formatRupiah(it.snapshotUnitPrice)}
                          </td>
                          <td className="py-2 px-3 text-right num-tabular font-bold text-stone-900 dark:text-stone-100">
                            {it.catalogUnitPrice !== undefined ? formatRupiah(it.catalogUnitPrice) : '-'}
                          </td>
                          <td className="py-2 px-3 text-center">
                            {it.status === 'MATCH' ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[9px] font-bold">
                                Cocok
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 text-[9px] font-bold" title={it.message}>
                                {it.status}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Financial Totals Reconciliation Box */}
              {auditResult && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-400 block text-[10px]">Subtotal:</span>
                    <span className={`font-bold ${auditResult.financialSummary.subtotalMatch ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                      {formatRupiah(auditResult.financialSummary.expectedSubtotal)}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-400 block text-[10px]">Diskon Kupon:</span>
                    <span className={`font-bold ${auditResult.financialSummary.discountMatch ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                      -{formatRupiah(auditResult.financialSummary.expectedDiscount)}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-400 block text-[10px]">Ongkos Kirim:</span>
                    <span className={`font-bold ${auditResult.financialSummary.deliveryFeeMatch ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                      {formatRupiah(auditResult.financialSummary.expectedDeliveryFee)}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700">
                    <span className="text-stone-400 block text-[10px]">Grand Total:</span>
                    <span className={`font-black ${auditResult.financialSummary.grandTotalMatch ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                      {formatRupiah(auditResult.financialSummary.expectedGrandTotal)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Items Shopping List */}
            <div className="space-y-2">
              <h4 className="font-bold text-stone-900 dark:text-stone-100">Rincian Belanja Snapshot Pesanan:</h4>
              <div className="divide-y divide-stone-100 dark:divide-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden p-2">
                {modalOrder.items.map((item, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">{item.productNameSnapshot}</span>
                      <span className="text-[11px] text-stone-400 block">
                        {item.quantity}x {item.optionLabelSnapshot} (Snapshot: {formatRupiah(item.unitPriceSnapshot)})
                      </span>
                    </div>
                    <span className="font-bold text-stone-900 dark:text-stone-100 num-tabular">
                      {formatRupiah(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Summary */}
            <div className="p-3 bg-stone-50 dark:bg-stone-800/40 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal Barang:</span>
                <span className="font-semibold num-tabular">{formatRupiah(modalOrder.subtotal)}</span>
              </div>
              {modalOrder.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Potongan Promo:</span>
                  <span className="num-tabular">-{formatRupiah(modalOrder.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-500">
                <span>Ongkos Pengiriman:</span>
                <span className="font-semibold num-tabular">{formatRupiah(modalOrder.deliveryFee)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-sm pt-2 border-t border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100">
                <span>Grand Total Pesanan:</span>
                <span className="text-emerald-700 dark:text-emerald-400 num-tabular">{formatRupiah(modalOrder.grandTotal)}</span>
              </div>
            </div>

            {/* Admin Financial Verification Actions */}
            <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-3">
              <label className="font-bold text-stone-900 dark:text-stone-100 block">
                Tindakan Otoritas Verifikasi Admin:
              </label>

              {modalOrder.financialVerificationStatus === 'verified_by_admin' ? (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Pesanan ini telah diverifikasi secara sah oleh Admin ({formatDate(modalOrder.verifiedAt || '')}).</span>
                </div>
              ) : modalOrder.financialVerificationStatus === 'rejected' ? (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-800 dark:text-red-300 font-semibold flex items-center gap-2">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>Pesanan telah ditolak oleh Admin.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!auditResult?.canApprove || modalOrder.paymentStatus !== 'paid_simulated' || actionLoading}
                      onClick={handleVerifyOrder}
                      className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 dark:disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold inline-flex items-center gap-1.5 shadow-sm wp-btn"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>{actionLoading ? 'Memproses...' : 'Sahkan & Verifikasi Pesanan'}</span>
                    </button>

                    {!showRejectForm && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => setShowRejectForm(true)}
                        className="px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-bold hover:bg-red-100 inline-flex items-center gap-1.5 wp-btn"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Tolak Pesanan</span>
                      </button>
                    )}
                  </div>

                  {/* Reject Form */}
                  {showRejectForm && (
                    <div className="p-3 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-800/80 space-y-2 wp-fade-in">
                      <label className="font-bold text-red-900 dark:text-red-300 block">
                        Alasan Penolakan Administratif:
                      </label>
                      <input
                        type="text"
                        value={rejectionReasonInput}
                        onChange={(e) => setRejectionReasonInput(e.target.value)}
                        placeholder="Contoh: Harga tidak cocok dengan katalog / produk kadaluarsa..."
                        className="w-full px-3 py-2 rounded-lg border border-red-300 dark:border-red-700 bg-white dark:bg-stone-900 text-xs text-stone-900 dark:text-stone-100 focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!rejectionReasonInput.trim() || actionLoading}
                          onClick={handleRejectOrder}
                          className="px-3 py-1.5 rounded-lg bg-red-700 text-white font-bold text-xs hover:bg-red-800 disabled:opacity-50 wp-btn"
                        >
                          Konfirmasi Penolakan
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRejectForm(false)}
                          className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 text-xs hover:bg-stone-50 dark:hover:bg-stone-800 wp-btn"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}

                  {!auditResult?.canApprove && modalOrder.paymentStatus === 'paid_simulated' && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 italic">
                      * Tombol verifikasi dinonaktifkan karena audit independen menemukan ketidaksesuaian data pesanan dengan katalog Firestore.
                    </p>
                  )}
                  {modalOrder.paymentStatus !== 'paid_simulated' && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 italic">
                      * Verifikasi hanya dapat dilakukan setelah pembeli menyelesaikan simulasi pembayaran (Status saat ini: {modalOrder.paymentStatus}).
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Operational Workflow Action Buttons (Existing) */}
            <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-3">
              <label className="font-bold text-stone-900 dark:text-stone-100 block">
                Ubah Status Pemenuhan Operasional Toko:
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(modalOrder.id, 'processing')}
                  className={`p-2 rounded-xl border text-xs font-bold wp-btn ${
                    modalOrder.orderStatus === 'processing'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
                  }`}
                >
                  Sedang Disiapkan
                </button>

                {modalOrder.fulfillmentType === 'delivery' ? (
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(modalOrder.id, 'delivering')}
                    className={`p-2 rounded-xl border text-xs font-bold wp-btn ${
                      modalOrder.orderStatus === 'delivering'
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    Sedang Diantar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(modalOrder.id, 'ready_for_pickup')}
                    className={`p-2 rounded-xl border text-xs font-bold wp-btn ${
                      modalOrder.orderStatus === 'ready_for_pickup'
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    Siap Diambil
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleUpdateStatus(modalOrder.id, 'completed')}
                  className={`p-2 rounded-xl border text-xs font-bold wp-btn ${
                    modalOrder.orderStatus === 'completed'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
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
