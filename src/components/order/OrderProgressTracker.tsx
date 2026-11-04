import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Package, 
  Truck, 
  Home, 
  Copy, 
  Check, 
  Sparkles,
  Clock,
  ShieldCheck,
  AlertCircle,
  XCircle
} from 'lucide-react';
import { Order, OrderStatus, PaymentStatus } from '../../types';
import { formatDate } from '../../utils';

interface OrderProgressTrackerProps {
  order: Order;
  onAdvanceFulfillment?: () => void;
}

export const OrderProgressTracker: React.FC<OrderProgressTrackerProps> = ({ 
  order,
  onAdvanceFulfillment 
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Map order status to stage index (0 to 3)
  const getStageIndex = (status: OrderStatus): number => {
    switch (status) {
      case 'awaiting_confirmation':
        return 0;
      case 'processing':
        return 1;
      case 'ready_for_pickup':
      case 'delivering':
        return 2;
      case 'completed':
        return 3;
      case 'cancelled':
        return -1;
      default:
        return 0;
    }
  };

  const currentStage = getStageIndex(order.orderStatus);
  const isPaid = order.paymentStatus === 'paid_simulated';
  const isCancelled = order.orderStatus === 'cancelled' || order.paymentStatus === 'cancelled';
  const isExpired = order.paymentStatus === 'expired';

  const stages = [
    {
      num: 1,
      title: 'Diterima',
      sub: formatDate(order.createdAt).split(' ')[1] || 'Pesanan Masuk',
      note: 'Pesanan Masuk',
      icon: CheckCircle2,
    },
    {
      num: 2,
      title: 'Diproses',
      sub: 'Sedang Dikemas',
      note: 'WarungPojok',
      icon: Package,
    },
    {
      num: 3,
      title: order.fulfillmentType === 'pickup' ? 'Siap Diambil' : 'Dikirim',
      sub: order.fulfillmentType === 'pickup' ? 'Di Gerai Warung' : 'Kurir Toko',
      note: 'Estimasi 15–30 mnt',
      icon: Truck,
    },
    {
      num: 4,
      title: 'Selesai',
      sub: order.fulfillmentType === 'pickup' ? 'Sudah Diambil' : 'Sampai Rumah',
      note: 'Nikmati Belanjaan',
      icon: Home,
    },
  ];

  return (
    <div className="rounded-3xl bg-[#e3f2ec] dark:bg-[#162722] p-6 sm:p-8 border border-emerald-300/80 dark:border-emerald-800/80 shadow-xs space-y-8 transition-colors">
      
      {/* Top Banner & Order Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-emerald-600/10 dark:border-emerald-800/40 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800 text-white text-[11px] font-semibold">
            {isPaid ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>TRANSAKSI BERHASIL & DIVERIFIKASI</span>
              </>
            ) : isCancelled ? (
              <>
                <XCircle className="w-3.5 h-3.5 text-rose-300" />
                <span>PESANAN DIBATALKAN</span>
              </>
            ) : isExpired ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-amber-300" />
                <span>WAKTU PEMBAYARAN KEDALUWARSA</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <span>MENUNGGU SIMULASI PEMBAYARAN</span>
              </>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-emerald-950 dark:text-emerald-100 tracking-tight flex items-center gap-2 pt-1">
            <span>🎉 Hore! Pesananmu Telah Diterima WarungPojok</span>
          </h2>
          <p className="text-xs sm:text-sm text-emerald-800/90 dark:text-emerald-300 max-w-xl">
            Terima kasih sudah belanja di warung tetangga tercinta. Pesanan <strong className="font-semibold text-emerald-950 dark:text-emerald-100">{order.orderNumber}</strong> sedang disiapkan dengan teliti & penuh kasih sayang!
          </p>
        </div>

        {/* Order Ref & Badge */}
        <div className="text-left sm:text-right shrink-0 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xs p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-900/80">
          <p className="text-[11px] text-stone-500 font-medium">Nomor Referensi Struk</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-mono font-black text-sm text-stone-900 dark:text-stone-100">
              {order.orderNumber}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 rounded-md hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-500 transition-colors"
              title="Salin nomor pesanan"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="mt-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-800 text-white text-[10px] font-bold">
              ● {order.fulfillmentType === 'pickup' ? 'Siap Ambil di Toko' : 'Siap Antar Kilat'}
            </span>
          </div>
        </div>
      </div>

      {/* 4-Stage Horizontal Stepper */}
      {!isCancelled && !isExpired ? (
        <div className="relative pt-2">
          
          {/* Connecting Line */}
          <div className="hidden sm:block absolute top-7 left-12 right-12 h-1 bg-stone-300 dark:bg-stone-700 -z-0">
            <div
              className="h-full bg-emerald-700 transition-all duration-500"
              style={{
                width: `${(Math.max(0, currentStage) / 3) * 100}%`,
              }}
            />
          </div>

          {/* Stepper Columns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-2 relative z-10">
            {stages.map((stage, idx) => {
              const isPast = currentStage > idx;
              const isCurrent = currentStage === idx;
              const Icon = stage.icon;

              return (
                <div key={stage.num} className="flex flex-col items-center text-center space-y-1.5">
                  
                  {/* Circle Icon Badge */}
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-xs transition-all shadow-sm ${
                      isPast
                        ? 'bg-emerald-700 text-white'
                        : isCurrent
                        ? 'bg-amber-600 text-white ring-4 ring-amber-200 dark:ring-amber-950/60 animate-pulse'
                        : 'bg-white dark:bg-stone-800 border-2 border-stone-300 dark:border-stone-600 text-stone-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Title & Timing */}
                  <div>
                    <p className={`text-xs font-bold leading-tight ${
                      isCurrent 
                        ? 'text-amber-800 dark:text-amber-300' 
                        : isPast 
                        ? 'text-emerald-950 dark:text-emerald-200' 
                        : 'text-stone-400'
                    }`}>
                      {stage.num}. {stage.title} {isCurrent && '●'}
                    </p>
                    <p className="text-[11px] font-semibold text-stone-700 dark:text-stone-300 mt-0.5">
                      {stage.sub}
                    </p>
                    <p className="text-[10px] text-stone-500">
                      {stage.note}
                    </p>
                  </div>

                </div>
              );
            })}
          </div>

          {/* Advance Fulfillment Demo Button (Showcase PKL evaluator utility) */}
          {onAdvanceFulfillment && currentStage < 3 && isPaid && (
            <div className="mt-6 pt-4 border-t border-emerald-600/10 dark:border-emerald-800/40 text-center">
              <button
                type="button"
                onClick={onAdvanceFulfillment}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-800/90 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Simulasikan Tahap Selanjutnya ({stages[currentStage + 1]?.title})</span>
              </button>
            </div>
          )}

        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-white/70 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-700 text-center text-xs text-stone-600 dark:text-stone-400">
          {isCancelled
            ? 'Pesanan ini telah dibatalkan dan reservasi stok telah dikembalikan ke katalog toko.'
            : 'Waktu pembayaran pesanan telah habis (15 menit). Silakan lakukan pemesanan ulang.'}
        </div>
      )}

    </div>
  );
};
