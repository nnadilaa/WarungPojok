import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Truck, 
  Store, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Phone, 
  MessageCircle, 
  ChevronRight, 
  ArrowLeft, 
  Receipt, 
  Package, 
  ShieldCheck,
  RotateCcw,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah, formatDate } from '../../utils';
import { Order, OrderStatus } from '../../types';

export const OrderTrackingPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();

  const [order, setOrder] = useState<Order | undefined>(() => {
    return storeService.getOrderById(orderId || '');
  });
  const [actionNotice, setActionNotice] = useState<string | null>(null);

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
          ID pesanan tidak valid atau pesanan belum pernah dibuat.
        </p>
        <Link
          to="/akun/pesanan"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-800 text-white rounded-full text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Riwayat Pesanan</span>
        </Link>
      </div>
    );
  }

  // 5-Stage Tracking Sequence
  const stages = [
    {
      id: 'step-1',
      title: 'Pesanan Diterima',
      desc: 'Pesanan masuk ke sistem dan stok bahan pokok telah diamankan.',
      time: formatDate(order.createdAt),
      isCompleted: true,
      isActive: false,
    },
    {
      id: 'step-2',
      title: 'Pembayaran Terverifikasi',
      desc: order.paymentStatus === 'paid_simulated' 
        ? 'Pembayaran simulasi telah lunas & terekam di sistem.' 
        : 'Menunggu konfirmasi pembayaran.',
      time: order.paidAt ? formatDate(order.paidAt) : order.paymentStatus === 'paid_simulated' ? 'Terkonfirmasi' : 'Tertunda',
      isCompleted: order.paymentStatus === 'paid_simulated',
      isActive: order.paymentStatus === 'pending',
    },
    {
      id: 'step-3',
      title: 'Sedang Dikemas WarungPojok',
      desc: 'Kurir dan kru warung menyeleksi sayuran & bahan masakan segar.',
      time: order.orderStatus === 'processing' || order.orderStatus === 'delivering' || order.orderStatus === 'ready_for_pickup' || order.orderStatus === 'completed' ? 'Selesai disortir' : 'Antrean kemas',
      isCompleted: ['delivering', 'ready_for_pickup', 'completed'].includes(order.orderStatus),
      isActive: order.orderStatus === 'processing',
    },
    {
      id: 'step-4',
      title: order.fulfillmentType === 'pickup' ? 'Siap Diambil di Warung' : 'Kurir Menuju Alamat Anda',
      desc: order.fulfillmentType === 'pickup'
        ? 'Pesanan sudah siap di etalase WarungPojok. Bawa nomor pesanan saat mengambil.'
        : 'Mas Budi (Kurir Tetangga) sedang meluncur mengantarkan paket belanjaan.',
      time: ['delivering', 'ready_for_pickup', 'completed'].includes(order.orderStatus) ? 'Sedang berjalan' : 'Segera meluncur',
      isCompleted: order.orderStatus === 'completed',
      isActive: ['delivering', 'ready_for_pickup'].includes(order.orderStatus),
    },
    {
      id: 'step-5',
      title: 'Pesanan Selesai',
      desc: 'Sembako telah diterima dengan baik di teras rumah pembeli. Selamat memasak!',
      time: order.completedAt ? formatDate(order.completedAt) : order.orderStatus === 'completed' ? 'Diterima' : 'Menunggu sampai',
      isCompleted: order.orderStatus === 'completed',
      isActive: false,
    },
  ];

  // Demo simulator to advance fulfillment step
  const handleAdvanceNextStage = () => {
    const nextMap: Record<OrderStatus, OrderStatus> = {
      awaiting_confirmation: 'processing',
      processing: order.fulfillmentType === 'pickup' ? 'ready_for_pickup' : 'delivering',
      ready_for_pickup: 'completed',
      delivering: 'completed',
      completed: 'completed',
      cancelled: 'cancelled',
    };

    const next = nextMap[order.orderStatus];
    if (next && next !== order.orderStatus) {
      storeService.updateOrderStatus(order.id, next);
      const updated = storeService.getOrderById(order.id);
      if (updated) {
        setOrder({ ...updated });
        setActionNotice(`Tahapan pelacakan berhasil dimajukan ke: "${next.replace(/_/g, ' ').toUpperCase()}"`);
        setTimeout(() => setActionNotice(null), 4000);
      }
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link to="/akun/pesanan" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Riwayat Pesanan
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Lacak Pengiriman
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Pelacakan Pesanan Sembako
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Lacak secara langsung perjalanan kurir dan persiapan belanjaan dapur Anda.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            to={`/pembayaran/${order.id}`}
            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-50 transition-colors shadow-xs"
          >
            Lihat Struk Pembayaran
          </Link>
        </div>
      </div>

      {/* Action Notice */}
      {actionNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-700 text-white text-xs font-medium flex items-center justify-between shadow-md animate-in fade-in">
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

      {/* 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: 5-Stage Timeline */}
        <div className="lg:col-span-7 space-y-6">
          
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-6">
            
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[11px] font-semibold text-stone-400 block">Nomor Referensi Struk:</span>
                <span className="font-extrabold text-base text-stone-900 dark:text-stone-100 font-mono">
                  {order.orderNumber}
                </span>
              </div>

              <div className="text-right">
                <span className="text-[11px] font-semibold text-stone-400 block">Estimasi Waktu Tiba:</span>
                <span className="font-extrabold text-sm text-emerald-800 dark:text-emerald-400">
                  {order.orderStatus === 'completed' ? 'Telah Diterima' : '15 – 30 Menit'}
                </span>
              </div>
            </div>

            {/* Vertical Timeline */}
            <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-stone-200 dark:before:bg-stone-800">
              {stages.map((stage, idx) => {
                return (
                  <div key={stage.id} className="relative group">
                    {/* Circle Node */}
                    <div className={`absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                      stage.isCompleted
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : stage.isActive
                        ? 'bg-amber-500 border-amber-500 text-white animate-pulse'
                        : 'bg-white dark:bg-[#15201d] border-stone-300 dark:border-stone-700 text-stone-300'
                    }`}>
                      {stage.isCompleted ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : stage.isActive ? (
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-stone-300 dark:bg-stone-700" />
                      )}
                    </div>

                    {/* Stage Content */}
                    <div className="space-y-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <h4 className={`text-xs sm:text-sm font-extrabold ${
                          stage.isCompleted || stage.isActive
                            ? 'text-stone-900 dark:text-stone-100'
                            : 'text-stone-400 dark:text-stone-500'
                        }`}>
                          {stage.title}
                        </h4>
                        <span className="text-[11px] text-stone-400 font-mono">
                          {stage.time}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                        {stage.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Showcase Simulation Button for Demonstrating Progress */}
            {order.orderStatus !== 'completed' && order.paymentStatus === 'paid_simulated' && (
              <div className="pt-4 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={handleAdvanceNextStage}
                  className="w-full py-3 px-4 rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Simulasi: Majukan Status Kurir Berikutnya</span>
                </button>
              </div>
            )}

          </div>

        </div>

        {/* Right Side: Courier & Destination Details */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Courier Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100 border-b border-stone-100 dark:border-stone-800 pb-3">
              Informasi Pengantar
            </h3>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold text-lg shrink-0">
                MB
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                    Mas Budi Santoso
                  </h4>
                  <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                    Kurir Resmi
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Honda Beat Hijau • B 4982 SKL
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80 text-xs text-stone-600 dark:text-stone-400 space-y-1">
              <div className="flex items-center gap-1.5 text-stone-900 dark:text-stone-200 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Protokol Higienis WarungPojok:</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Kurir membawa tas insulasi khusus agar telur utuh dan sayuran tetap segar sampai di depan pintu Anda.
              </p>
            </div>

            <div className="pt-1 flex gap-2">
              <a
                href="https://wa.me/6281288997766?text=Halo%20Mas%20Budi%20Kurir%20WarungPojok%2C%20mau%20tanya%20pesanan%20saya"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chat Kurir WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Delivery Address / Pickup Location Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-3">
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100 border-b border-stone-100 dark:border-stone-800 pb-3">
              {order.fulfillmentType === 'pickup' ? 'Titik Pengambilan di Warung' : 'Tujuan Pengantaran'}
            </h3>

            <div className="flex items-start gap-2.5 text-xs">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-stone-900 dark:text-stone-100">
                  {order.customerSnapshot.name} ({order.customerSnapshot.phone})
                </p>
                <p className="text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                  {order.fulfillmentType === 'pickup' 
                    ? 'Jl. Kemuning Raya No. 14, RT 03/RW 05, Tebet Barat, Jakarta Selatan 12810' 
                    : order.deliveryAddress || 'Alamat belum diatur'}
                </p>
                {order.customerNote && (
                  <p className="text-[11px] text-stone-500 italic mt-2 bg-stone-50 dark:bg-stone-800/50 p-2 rounded-xl">
                    Catatan: "{order.customerNote}"
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Items Summary */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-stone-100 dark:border-stone-800 pb-2">
              <span className="font-extrabold text-stone-900 dark:text-stone-100">
                Isi Keranjang Belanja ({order.items.length} Barang)
              </span>
              <span className="font-bold text-emerald-800 dark:text-emerald-400">
                {formatRupiah(order.grandTotal)}
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {order.items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-center text-stone-700 dark:text-stone-300">
                  <span className="truncate pr-2">
                    {it.quantity}x {it.productNameSnapshot} ({it.optionLabelSnapshot})
                  </span>
                  <span className="font-semibold tabular-nums shrink-0">
                    {formatRupiah(it.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
