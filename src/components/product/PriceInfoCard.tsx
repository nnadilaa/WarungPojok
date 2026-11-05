import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Clock, 
  Sparkles, 
  Egg, 
  Droplet, 
  Flame, 
  Cookie,
  Wheat,
  Package
} from 'lucide-react';
import { PriceHistory } from '../../types';
import { formatRupiah } from '../../utils';

interface PriceInfoCardProps {
  priceHistories: PriceHistory[];
}

export const PriceInfoCard: React.FC<PriceInfoCardProps> = ({ priceHistories }) => {
  // Helper to determine specific product icon and badge styling
  const getProductVisual = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('telur')) {
      return {
        icon: Egg,
        bgColor: 'bg-amber-100 dark:bg-amber-950/80',
        textColor: 'text-amber-800 dark:text-amber-300',
      };
    }
    if (lower.includes('minyak')) {
      return {
        icon: Droplet,
        bgColor: 'bg-yellow-100 dark:bg-yellow-950/80',
        textColor: 'text-yellow-800 dark:text-yellow-300',
      };
    }
    if (lower.includes('cabai') || lower.includes('cabe')) {
      return {
        icon: Flame,
        bgColor: 'bg-red-100 dark:bg-red-950/80',
        textColor: 'text-red-700 dark:text-red-300',
      };
    }
    if (lower.includes('gula')) {
      return {
        icon: Cookie,
        bgColor: 'bg-amber-50 dark:bg-amber-900/40',
        textColor: 'text-amber-700 dark:text-amber-300',
      };
    }
    if (lower.includes('beras')) {
      return {
        icon: Wheat,
        bgColor: 'bg-emerald-100 dark:bg-emerald-950/80',
        textColor: 'text-emerald-800 dark:text-emerald-300',
      };
    }
    return {
      icon: Package,
      bgColor: 'bg-stone-100 dark:bg-stone-800',
      textColor: 'text-stone-700 dark:text-stone-300',
    };
  };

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

      {/* List of items with specific product icons */}
      <div className="space-y-2.5">
        {priceHistories.slice(0, 4).map((item) => {
          const visual = getProductVisual(item.productName);
          const Icon = visual.icon;

          return (
            <div 
              key={item.id}
              className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-stone-50 dark:hover:bg-stone-800/40 transition-colors group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Product-specific icon badge */}
                <div className={`w-8 h-8 rounded-xl ${visual.bgColor} ${visual.textColor} flex items-center justify-center shrink-0 shadow-xs`}>
                  <Icon className="w-4 h-4" />
                </div>

                <div className="min-w-0">
                  <h4 className="font-semibold text-xs text-stone-900 dark:text-stone-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                    {item.productName}
                  </h4>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                    {item.unitLabel}
                  </p>
                </div>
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
                      <ArrowDownRight className="w-3 h-3 inline mr-0.5" />
                      <span>Turun {formatRupiah(item.changeAmount)}</span>
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className="w-3 h-3 inline mr-0.5" />
                      <span>Naik {formatRupiah(item.changeAmount)}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
          <Sparkles className="w-3 h-3 text-emerald-600" />
          <span>Diperbarui langsung dari pasar induk</span>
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
