import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ArrowRight, 
  QrCode, 
  CreditCard, 
  Banknote, 
  Copy, 
  PackageCheck,
  Receipt,
  Sparkles,
  ChevronRight,
  Store,
  ChevronLeft
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { firebaseOrderService } from '../../services/firebase';
import { formatRupiah, formatDate } from '../../utils';
import { Order, OrderStatus } from '../../types';
import { OrderProgressTracker } from '../../components/order/OrderProgressTracker';

export const PaymentPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | undefined>(() => {
    return storeService.getOrderById(orderId || '');
  });

  const [timeLeft, setTimeLeft] = useState<{ minutes: number; seconds: number }>({
    minutes: 15,
    seconds: 0,
  });
  const [copiedVa, setCopiedVa] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Subscribe to real-time Firestore order updates with fallback
  useEffect(() => {
    if (!orderId) return;

    let isCancelled = false;
    // Initial fetch from Firestore
    firebaseOrderService.getOrderById(orderId).then((fsOrder) => {
      if (!isCancelled && fsOrder) {
        setOrder(fsOrder);
      }
    }).catch(() => {});

    const unsub = firebaseOrderService.subscribeOrder(
      orderId,
      (fsOrder) => {
        if (!isCancelled && fsOrder) {
          setOrder(fsOrder);
        }
      },
      () => {
        // Fallback to local store
        if (!isCancelled) {
          const localOrder = storeService.getOrderById(orderId);
          if (localOrder) setOrder(localOrder);
        }
      }
    );

    return () => {
      isCancelled = true;
      unsub();
    };
  }, [orderId]);

  // Poll & Countdown timer calculation
  useEffect(() => {
    if (!order) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const expTime = new Date(order.expiresAt).getTime();
      const diff = expTime - now;

      if (diff <= 0) {
        setTimeLeft({ minutes: 0, seconds: 0 });
        if (order.paymentStatus === 'pending') {
          // Trigger lazy on-demand expiration
          firebaseOrderService.checkAndExpireOrder(order.id).catch(() => {});
          storeService.checkAndExpireOrdersOnDemand();
          const refreshed = storeService.getOrderById(order.id);
          if (refreshed) setOrder(refreshed);
        }
      } else {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ minutes, seconds });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [order]);

  if (!order) {
    return (
      <div className="py-20 text-center max-w-md mx-auto space-y-4 px-4">
        <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Pesanan Tidak Ditemukan
        </h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Nomor referensi struk tidak terdaftar di sistem WarungPojok atau URL tidak lengkap.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-800 text-white rounded-full text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    );
  }

  const handleSimulatePaymentSuccess = async () => {
    if (!order) return;
    setIsProcessing(true);
    setActionMessage('');

    try {
      await firebaseOrderService.simulatePayment(order.id);
      setActionMessage('Simulasi pembayaran berhasil dikirim! Menunggu konfirmasi & verifikasi admin toko.');
    } catch (fsErr: any) {
      // Fallback for demo local orders
      const res = storeService.simulatePaymentSuccess(order.id, 'Pembeli (Showcase PKL)');
      if (res.success && res.order) {
        setOrder({ ...res.order });
        setActionMessage('Simulasi pembayaran berhasil! Menunggu konfirmasi admin toko.');
      } else {
        setActionMessage(fsErr.message || res.message);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setIsProcessing(true);
    setActionMessage('');

    try {
      await firebaseOrderService.cancelOrder(order.id);
      setActionMessage('Pesanan berhasil dibatalkan oleh pembeli.');
    } catch (fsErr: any) {
      const res = storeService.cancelOrder(order.id, 'Dibatalkan oleh pembeli di halaman simulasi', 'Pembeli');
      if (res.success && res.order) {
        setOrder({ ...res.order });
        setActionMessage('Pesanan berhasil dibatalkan.');
      } else {
        setActionMessage(fsErr.message || res.message);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAdvanceFulfillment = () => {
    if (!order) return;
    const nextStatus: Record<OrderStatus, OrderStatus> = {
      awaiting_confirmation: 'processing',
      processing: order.fulfillmentType === 'pickup' ? 'ready_for_pickup' : 'delivering',
      ready_for_pickup: 'completed',
      delivering: 'completed',
      completed: 'completed',
      cancelled: 'cancelled',
    };
    const next = nextStatus[order.orderStatus];
    if (next && next !== order.orderStatus) {
      const ok = storeService.updateOrderStatus(order.id, next);
      if (ok) {
        const refreshed = storeService.getOrderById(order.id);
        if (refreshed) {
          setOrder({ ...refreshed });
          setActionMessage(`Status pesanan dimajukan menjadi: ${next}`);
        }
      }
    }
  };

  const isPending = order.paymentStatus === 'pending';
  const isPaid = order.paymentStatus === 'paid_simulated';
  const isCancelled = order.paymentStatus === 'cancelled';
  const isExpired = order.paymentStatus === 'expired';

  // Demo Virtual Account Number
  const customerPhone = order.customerSnapshot?.phone || '081234567';
  const vaNumber = `88090${customerPhone.replace(/[^0-9]/g, '').slice(-7) || '1234567'}`;

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link to="/akun/pesanan" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Pesanan Saya
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Detail & Simulasi Pembayaran
        </span>
      </nav>

      {/* Action Message Alert */}
      {actionMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionMessage('')}
            className="text-emerald-700 hover:text-emerald-900 dark:hover:text-emerald-100 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 1. Four-Stage Order Progress Tracker Component */}
      <OrderProgressTracker
        order={order}
        onAdvanceFulfillment={isPaid ? handleAdvanceFulfillment : undefined}
      />

      {/* 2. Payment Method Card & Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Simulation Actions & Instructions */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Status Box if Pending */}
          {isPending && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-6">
              
              <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-4">
                <div className="space-y-0.5">
                  <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                    Instruksi Pembayaran Simulasi
                  </h3>
                  <p className="text-xs text-stone-500">
                    Metode: <strong className="text-emerald-800 dark:text-emerald-400">{order.paymentMethod.replace(/_/g, ' ').toUpperCase()}</strong>
                  </p>
                </div>

                {/* Expiration Timer Badge */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold font-mono">
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    Sisa Waktu: {String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </div>
              </div>

              {/* QRIS Graphic if QRIS */}
              {order.paymentMethod === 'qris_simulated' && (
                <div className="text-center space-y-4">
                  <div className="w-48 h-48 mx-auto p-4 bg-white rounded-2xl border-2 border-stone-200 dark:border-stone-700 shadow-md flex flex-col items-center justify-center">
                    <div className="w-full h-full border border-dashed border-stone-300 rounded-xl flex flex-col items-center justify-center bg-stone-50">
                      <QrCode className="w-24 h-24 text-stone-800 mb-1" />
                      <span className="text-[10px] font-bold text-stone-600">QRIS STANDAR SIMULASI</span>
                      <span className="text-[9px] text-stone-400">NMID: WP-DEMO-2026</span>
                    </div>
                  </div>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto">
                    Buka aplikasi e-wallet (GoPay, OVO, Dana) atau m-Banking apa saja, lalu tekan tombol simulasi di bawah untuk mencatat transaksi sukses.
                  </p>
                </div>
              )}

              {/* Virtual Account Details if Bank Transfer */}
              {order.paymentMethod.startsWith('bank_transfer') && (
                <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-500 font-medium">Nomor Virtual Account Demo:</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(vaNumber);
                        setCopiedVa(true);
                        setTimeout(() => setCopiedVa(false), 2000);
                      }}
                      className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                    >
                      {copiedVa ? '✓ Tersalin' : 'Salin Nomor VA'}
                    </button>
                  </div>
                  <p className="font-mono text-xl font-black text-stone-900 dark:text-stone-100 tracking-wider">
                    {vaNumber}
                  </p>
                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    Nama Rekening: <strong>WarungPojok Sembako / {order.customerSnapshot?.name || 'Pelanggan'}</strong>
                  </p>
                </div>
              )}

              {/* COD Instructions */}
              {order.paymentMethod === 'cod_simulated' && (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-stone-700 dark:text-stone-300 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
                    <Banknote className="w-4 h-4 text-emerald-700" />
                    <span>Instruksi Bayar di Tempat (COD):</span>
                  </div>
                  <p className="leading-relaxed">
                    Siapkan uang pas sejumlah <strong>{formatRupiah(order.grandTotal)}</strong> saat kurir tetangga WarungPojok sampai di rumah.
                  </p>
                </div>
              )}

              {/* Simulation CTA Action Buttons */}
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={handleSimulatePaymentSuccess}
                  disabled={isProcessing}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simulasikan Pembayaran Berhasil</span>
                </button>

                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={isProcessing}
                  className="w-full py-2.5 px-4 rounded-2xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Batalkan Pesanan (Lepaskan Stok)</span>
                </button>
              </div>

            </div>
          )}

          {/* Paid Success Notice */}
          {isPaid && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
                    Pembayaran Berhasil Diverifikasi
                  </h3>
                  <p className="text-xs text-stone-500">
                    Terverifikasi pada: {formatDate(order.paidAt || order.createdAt)}
                  </p>
                </div>
              </div>

              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                Stok fisik telah dikurangkan dari gudang persediaan WarungPojok. Kurir resmi kami sedang menyiapkan belanjaan dapur Anda dengan higienis.
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/produk"
                  className="px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-xs"
                >
                  Belanja Produk Lainnya
                </Link>
                <Link
                  to="/akun/pesanan"
                  className="px-5 py-2.5 rounded-full border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
                >
                  Lihat Semua Pesanan Saya
                </Link>
              </div>
            </div>
          )}

          {/* Order Details: Address & Notes */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-4 text-xs">
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 border-b border-stone-100 dark:border-stone-800 pb-2">
              Informasi Pengantaran
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-stone-500 block mb-0.5">Penerima:</span>
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  {order.customerSnapshot?.name} ({order.customerSnapshot?.phone})
                </p>
              </div>

              <div>
                <span className="text-stone-500 block mb-0.5">Tipe Pengambilan:</span>
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  {order.fulfillmentType === 'pickup' ? 'Ambil Sendiri di Warung' : 'Diantar Kurir Warung'}
                </p>
              </div>

              {order.deliveryAddress && (
                <div className="sm:col-span-2">
                  <span className="text-stone-500 block mb-0.5">Alamat Pengantaran:</span>
                  <p className="font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">
                    {order.deliveryAddress}
                  </p>
                </div>
              )}

              {order.customerNote && (
                <div className="sm:col-span-2">
                  <span className="text-stone-500 block mb-0.5">Catatan Khusus:</span>
                  <p className="text-stone-700 dark:text-stone-300 italic">
                    "{order.customerNote}"
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Side: Order Items Recap */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-5">
            
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-700" />
                <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                  Rincian Struk Belanja
                </h3>
              </div>
              <span className="text-xs text-stone-500">
                {order.items.length} Item
              </span>
            </div>

            {/* Item List */}
            <div className="divide-y divide-stone-100 dark:divide-stone-800 max-h-72 overflow-y-auto pr-1">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {item.productNameSnapshot}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {item.optionLabelSnapshot} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations */}
            <div className="space-y-2 pt-3 border-t border-stone-100 dark:border-stone-800 text-xs">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal Barang:</span>
                <span className="tabular-nums font-medium">{formatRupiah(order.subtotal)}</span>
              </div>

              {order.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Diskon Promo:</span>
                  <span className="tabular-nums">−{formatRupiah(order.discountTotal)}</span>
                </div>
              )}

              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Biaya Pengantaran:</span>
                <span className="tabular-nums font-medium">
                  {order.deliveryFee === 0 ? 'Gratis' : formatRupiah(order.deliveryFee)}
                </span>
              </div>

              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Biaya Kemasan Ramah Lingkungan:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Gratis</span>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-stone-700 flex justify-between items-baseline">
                <span className="font-black text-sm text-stone-900 dark:text-stone-100">
                  Total Tagihan:
                </span>
                <span className="font-black text-xl text-emerald-800 dark:text-emerald-400 tabular-nums">
                  {formatRupiah(order.grandTotal)}
                </span>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
