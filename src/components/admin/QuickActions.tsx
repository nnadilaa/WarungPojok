import React from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, ShoppingBag, Boxes, Receipt, LineChart, ChevronRight } from 'lucide-react';

export const QuickActions: React.FC = () => {
  const actions = [
    {
      label: 'Tambah Produk',
      description: 'Tambah item sembako baru ke katalog',
      path: '/admin/produk/tambah',
      icon: PlusCircle,
      iconColor: 'text-emerald-700 dark:text-emerald-400',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    },
    {
      label: 'Kelola Pesanan',
      description: 'Konfirmasi, siapkan, dan atur pengantaran',
      path: '/admin/pesanan',
      icon: ShoppingBag,
      iconColor: 'text-sky-700 dark:text-sky-400',
      iconBg: 'bg-sky-50 dark:bg-sky-950/60',
    },
    {
      label: 'Tambah Stok Fisik',
      description: 'Catat mutasi barang masuk supplier',
      path: '/admin/persediaan',
      icon: Boxes,
      iconColor: 'text-teal-700 dark:text-teal-400',
      iconBg: 'bg-teal-50 dark:bg-teal-950/60',
    },
    {
      label: 'Catat Pengeluaran',
      description: 'Catat biaya operasional & listrik warung',
      path: '/admin/pengeluaran',
      icon: Receipt,
      iconColor: 'text-rose-700 dark:text-rose-400',
      iconBg: 'bg-rose-50 dark:bg-rose-950/60',
    },
    {
      label: 'Lihat Laporan HPP',
      description: 'Evaluasi omzet, HPP, dan estimasi laba',
      path: '/admin/laporan',
      icon: LineChart,
      iconColor: 'text-purple-700 dark:text-purple-400',
      iconBg: 'bg-purple-50 dark:bg-purple-950/60',
    },
  ];

  return (
    <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800/80">
        <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider">
          Aksi Cepat Operasional
        </h4>
        <span className="text-[11px] text-stone-400">Pintasan praktis kelola warung</span>
      </div>

      {/* Responsive Grid: 3 cols on desktop, 2 on tablet, 1 on mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.label}
              to={act.path}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 hover:border-emerald-600 dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-all shadow-2xs group min-h-[72px]"
            >
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <div className={`w-10 h-10 rounded-xl ${act.iconBg} ${act.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-xs text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-tight">
                    {act.label}
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5 leading-tight">
                    {act.description}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-300 dark:text-stone-600 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
};
