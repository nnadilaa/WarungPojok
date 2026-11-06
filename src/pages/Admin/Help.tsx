import React from 'react';
import { HelpCircle, BookOpen, ShieldCheck, ShoppingBag, Boxes, DollarSign } from 'lucide-react';

export const AdminHelp: React.FC = () => {
  const guides = [
    {
      icon: ShoppingBag,
      title: 'Alur Manajemen Pesanan & Pembayaran Simulasi',
      desc: 'Saat pembeli checkout, stok ditahan selama 15 menit. Ketika pembeli menekan tombol simulasi bayar sukses, stok fisik (onHand) dipotong secara permanen dan status menjadi paid_simulated.',
    },
    {
      icon: Boxes,
      title: 'Pengelolaan Inventaris & Mutasi Stok',
      desc: 'Setiap penambahan barang dari pasar/supplier dicatat melalui Barang Masuk. Kerusakan barang fisik dicatat melalui Barang Keluar, dan opname fisik dapat diselaraskan di menu Penyesuaian.',
    },
    {
      icon: DollarSign,
      title: 'Perhitungan Laba & HPP Snapshot',
      desc: 'HPP (Harga Pokok Penjualan) dihitung berdasarkan modal dasar saat transaksi dilakukan (snapshot). Laba Kotor = Omzet - HPP. Estimasi Laba Bersih = Laba Kotor - Pengeluaran Operasional Toko.',
    },
    {
      icon: ShieldCheck,
      title: 'Integritas Akademik & Showcase PKL',
      desc: 'Aplikasi ini dirancang sebagai sistem informasi persediaan dan penjualan untuk demonstrasi PKL. Seluruh pembayaran bersifat simulasi dan tidak memproses uang nyata.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Pusat Bantuan & Panduan Operasional Toko
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Panduan ringkas penggunaan sistem informasi WarungPojok untuk administrator.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {guides.map((g, idx) => {
          const Icon = g.icon;
          return (
            <div
              key={idx}
              className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-3"
            >
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                {g.title}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                {g.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="bg-emerald-50/60 dark:bg-emerald-950/20 rounded-3xl p-5 border border-emerald-200 dark:border-emerald-800/80 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
        <h4 className="font-bold flex items-center gap-1.5">
          <BookOpen className="w-4 h-4" />
          <span>Informasi Laporan PKL:</span>
        </h4>
        <p className="leading-relaxed">
          Judul: “Perancangan dan Implementasi Sistem Informasi Persediaan dan Penjualan Berbasis Web pada UMKM Toko Sembako (WarungPojok)”. Seluruh struktur data dan alur transaksi telah dirancang secara modular dan mematuhi kaidah software engineering.
        </p>
      </div>
    </div>
  );
};
