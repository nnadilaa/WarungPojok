import React from 'react';
import { Link } from 'react-router-dom';
import { formatRupiah } from '../../utils';
import { Award, ChevronRight } from 'lucide-react';

interface TopProductItem {
  id: string;
  name: string;
  categoryName: string;
  imageUrl: string;
  soldCount: number;
  unitLabel: string;
  estimatedRevenue: number;
}

interface TopProductsTableProps {
  products: TopProductItem[];
}

export const TopProductsTable: React.FC<TopProductsTableProps> = ({ products }) => {
  return (
    <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800/80">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
              Produk Terlaris
            </h3>
            <p className="text-[11px] text-stone-400">
              Komoditas sembako dengan putaran pesanan tertinggi
            </p>
          </div>
        </div>
        <Link
          to="/admin/produk"
          className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
        >
          <span>Katalog</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* List */}
      {products.length === 0 ? (
        <p className="text-xs text-stone-400 py-8 text-center">
          Belum ada data penjualan produk.
        </p>
      ) : (
        <div className="divide-y divide-stone-100 dark:divide-stone-800/80 text-xs">
          {products.map((item, index) => (
            <div
              key={item.id}
              className="py-3 flex items-center justify-between gap-3 hover:bg-stone-50/70 dark:hover:bg-stone-800/40 px-2 rounded-2xl transition-colors"
            >
              {/* Product Info */}
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-5 font-black text-stone-300 dark:text-stone-600 text-center text-xs">
                  #{index + 1}
                </span>

                <img
                  src={item.imageUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                />

                <div className="min-w-0">
                  <h4 className="font-bold text-stone-900 dark:text-stone-100 truncate text-xs sm:text-sm">
                    {item.name}
                  </h4>
                  <div className="flex items-center gap-2 text-[11px] text-stone-400 mt-0.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-[10px] font-semibold">
                      {item.categoryName}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {item.soldCount} {item.unitLabel} terjual
                    </span>
                  </div>
                </div>
              </div>

              {/* Sales Value */}
              <div className="text-right shrink-0">
                <div className="font-extrabold text-stone-900 dark:text-stone-100 num-tabular text-xs sm:text-sm">
                  {formatRupiah(item.estimatedRevenue)}
                </div>
                <span className="text-[10px] text-stone-400">
                  Estimasi Omzet
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
