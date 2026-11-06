import React from 'react';
import { Link } from 'react-router-dom';
import { Product } from '../../types';
import { Boxes, AlertTriangle, XCircle, CheckCircle2, ChevronRight } from 'lucide-react';

interface InventoryAlertsProps {
  outOfStock: Product[];
  lowStock: Product[];
  safeStock: Product[];
}

export const InventoryAlerts: React.FC<InventoryAlertsProps> = ({
  outOfStock,
  lowStock,
  safeStock,
}) => {
  const criticalItems = [...outOfStock, ...lowStock];

  return (
    <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800/80">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 flex items-center justify-center">
            <Boxes className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
              Kondisi Inventaris & Stok
            </h3>
            <p className="text-[11px] text-stone-400">
              Pemantauan stok fisik versus reservasi pesanan
            </p>
          </div>
        </div>

        <Link
          to="/admin/persediaan"
          className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
        >
          <span>Kelola Stok</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3 Status Counters */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-red-700 dark:text-red-400 mb-1">
            <XCircle className="w-3.5 h-3.5" />
            <span>Habis</span>
          </div>
          <div className="text-xl font-black text-red-800 dark:text-red-300 num-tabular">
            {outOfStock.length}
          </div>
        </div>

        <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 mb-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Menipis</span>
          </div>
          <div className="text-xl font-black text-amber-800 dark:text-amber-300 num-tabular">
            {lowStock.length}
          </div>
        </div>

        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Aman</span>
          </div>
          <div className="text-xl font-black text-emerald-800 dark:text-emerald-300 num-tabular">
            {safeStock.length}
          </div>
        </div>
      </div>

      {/* Critical Stock List */}
      <div className="space-y-2 pt-1">
        <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
          Perlu Segera Ditambah:
        </span>

        {criticalItems.length === 0 ? (
          <div className="p-4 bg-stone-50 dark:bg-stone-800/40 rounded-2xl text-center text-xs text-stone-500 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Seluruh komoditas sembako memiliki stok aman.</span>
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-stone-800/80 text-xs">
            {criticalItems.slice(0, 5).map((prod) => {
              const available = prod.onHandQtyBase - prod.reservedQtyBase;
              const isOut = available <= 0;

              return (
                <div
                  key={prod.id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-stone-900 dark:text-stone-100 truncate">
                      {prod.name}
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      Fisik: {prod.onHandQtyBase} • Ditahan order: {prod.reservedQtyBase}
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 num-tabular ${
                      isOut
                        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {isOut ? 'Habis (0)' : `Sisa ${available} ${prod.baseUnit.label}`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CTA Button */}
      <Link
        to="/admin/persediaan"
        className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
      >
        <Boxes className="w-4 h-4" />
        <span>Buka Manajemen Inventaris & Mutasi Stok</span>
      </Link>
    </div>
  );
};
