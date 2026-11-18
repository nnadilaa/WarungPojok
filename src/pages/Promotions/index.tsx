import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, Copy, Check, ChevronRight, Sparkles } from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah } from '../../utils';

export const PromotionsPage: React.FC = () => {
  const promotions = storeService.getPromotions();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="space-y-6 pb-16">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Kupon & Promo Toko
        </span>
      </nav>

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" />
          <span>Belanja Hemat Tetangga</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
          Kupon Diskon & Promo Aktif
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1 max-w-xl">
          Gunakan kode promo berikut saat proses checkout di keranjang belanja untuk mendapatkan potongan harga langsung.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {promotions.map((promo) => (
          <div
            key={promo.id}
            className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs flex flex-col justify-between gap-4 wp-card-interactive wp-theme-surface"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
                  {promo.discountType === 'fixed'
                    ? `Potongan ${formatRupiah(promo.discountValue)}`
                    : `Diskon ${promo.discountValue}%`}
                </span>
                <span className="text-[11px] text-stone-400 font-medium">Aktif</span>
              </div>

              <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                {promo.name}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                {promo.description}
              </p>
              <div className="text-[11px] text-stone-400">
                Syarat: Minimal pembelian {formatRupiah(promo.minPurchase)}
              </div>
            </div>

            {/* Code Copy Box */}
            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-dashed border-stone-300 dark:border-stone-700 flex items-center justify-between gap-2">
              <span className="font-mono font-extrabold text-sm text-emerald-800 dark:text-emerald-400 tracking-wider">
                {promo.code}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(promo.code)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-bold text-stone-700 dark:text-stone-200 flex items-center gap-1.5 shadow-2xs wp-btn"
              >
                {copiedCode === promo.code ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-stone-400" />
                    <span>Salin Kode</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
