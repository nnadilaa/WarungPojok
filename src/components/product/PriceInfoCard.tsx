import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, Clock, Sparkles } from 'lucide-react';
import { PriceHistory } from '../../types';
import { formatRupiah } from '../../utils';

interface PriceInfoCardProps {
  priceHistories: PriceHistory[];
}

export const PriceInfoCard: React.FC<PriceInfoCardProps> = ({ priceHistories }) => {
  return (
    <div className="bg-white dark:bg-[#15201d] rounded-2xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-sm relative overflow-hidden">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-100 dark:border-stone-800/80">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 tracking-tight flex items-center gap-1.5">
            Info Harga Hari Ini
          </h3>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800/60 px-2 py-0.5 rounded-md">
          <Clock className="w-3 h-3 text-stone-400" />
          <span>Pukul 07.00 WIB</span>
        </div>
      </div>

      {/* List of items */}
      <div className="space-y-3">
        {priceHistories.slice(0, 4).map((item) => (
          <div 
            key={item.id}
            className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-stone-50 dark:hover:bg-stone-800/40 transition-colors"
          >
            <div className="min-w-0">
              <h4 className="font-semibold text-xs text-stone-900 dark:text-stone-100 truncate">
                {item.productName}
              </h4>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {item.unitLabel}
              </p>
            </div>

            <div className="text-right shrink-0">
              <div className="font-bold text-xs text-stone-900 dark:text-stone-100 num-tabular">
                {formatRupiah(item.newPrice)}
              </div>
              <div
                className={`flex items-center justify-end text-[10px] font-semibold ${
                  item.changeDirection === 'down'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {item.changeDirection === 'down' ? (
                  <>
                    <ArrowDownRight className="w-3 h-3 inline" />
                    <span>Turun {formatRupiah(item.changeAmount)}</span>
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="w-3 h-3 inline" />
                    <span>Naik {formatRupiah(item.changeAmount)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
          <Sparkles className="w-3 h-3 text-emerald-600" />
          <span>Diperbarui setiap pagi langsung dari pasar induk</span>
        </div>
        <Link
          to="/produk"
          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
        >
          Semua Sembako →
        </Link>
      </div>

    </div>
  );
};
