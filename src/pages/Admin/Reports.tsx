import React, { useState } from 'react';
import { 
  LineChart, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  Receipt, 
  HelpCircle, 
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah, formatDateShort } from '../../utils';

export const AdminReports: React.FC = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const report = storeService.getFinancialReport(startDate || undefined, endDate || undefined);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Laporan Penjualan, HPP & Estimasi Laba
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Laporan keuangan transparan berdasarkan transaksi lunas simulasi dan modal tercatat pada saat pemesanan.
        </p>
      </div>

      {/* Date Range Filter Bar */}
      <div className="bg-white dark:bg-[#15201d] rounded-2xl p-4 border border-stone-200/90 dark:border-stone-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-emerald-600" />
          <span className="font-bold text-stone-900 dark:text-stone-100">Filter Rentang Waktu:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-stone-400">Dari:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-stone-400">Sampai:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100"
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-stone-400 hover:text-stone-700 px-2 py-1 text-xs underline"
            >
              Reset Tanggal
            </button>
          )}
        </div>
      </div>

      {/* Educational Banner (Omzet vs Laba) */}
      <div className="bg-blue-50/70 dark:bg-blue-950/30 rounded-2xl p-4 border border-blue-200/70 dark:border-blue-800/60 flex items-start gap-3 text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
        <HelpCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-bold mb-0.5">Definisi Metrik Laporan Finansial Toko:</strong>
          <p>
            • <strong>Omzet (Penjualan Bersih)</strong>: Total rupiah yang dibayarkan pembeli pada pesanan yang sudah berstatus <em>paid_simulated</em> (pesanan pending/batal tidak dihitung).<br />
            • <strong>HPP (Harga Pokok Penjualan)</strong>: Total modal barang terjual berdasarkan <em>snapshot</em> harga modal saat transaksi terjadi.<br />
            • <strong>Laba Kotor</strong>: Pendapatan Penjualan dikurangi HPP Modal.<br />
            • <strong>Estimasi Laba Bersih</strong>: Laba Kotor dikurangi Total Pengeluaran Operasional toko.
          </p>
        </div>
      </div>

      {/* Financial Statement Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Omzet */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-1.5">
          <span className="text-xs text-stone-500 font-semibold block">1. Total Omzet Penjualan</span>
          <div className="text-2xl font-black text-stone-900 dark:text-stone-100 num-tabular">
            {formatRupiah(report.totalRevenue)}
          </div>
          <span className="text-[11px] text-stone-400 block">
            {report.orderCount} transaksi lunas simulasi
          </span>
        </div>

        {/* HPP Modal */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-1.5">
          <span className="text-xs text-stone-500 font-semibold block">2. Total HPP (Modal Barang)</span>
          <div className="text-2xl font-black text-stone-700 dark:text-stone-300 num-tabular">
            {formatRupiah(report.totalHPP)}
          </div>
          <span className="text-[11px] text-stone-400 block">
            Dihitung dari modal snapshot saat order
          </span>
        </div>

        {/* Laba Kotor */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-1.5">
          <span className="text-xs text-stone-500 font-semibold block">3. Laba Kotor (Gross Profit)</span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 num-tabular">
            {formatRupiah(report.grossProfit)}
          </div>
          <span className="text-[11px] text-stone-400 block">
            Omzet - HPP Modal Barang
          </span>
        </div>

        {/* Laba Bersih */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-emerald-300 dark:border-emerald-800 shadow-xs space-y-1.5 bg-emerald-50/40 dark:bg-emerald-950/20">
          <span className="text-xs text-emerald-800 dark:text-emerald-300 font-bold block">4. Estimasi Laba Bersih</span>
          <div className="text-2xl font-black text-emerald-800 dark:text-emerald-400 num-tabular">
            {formatRupiah(report.netEstimatedProfit)}
          </div>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block font-medium">
            Laba Kotor - Pengeluaran ({formatRupiah(report.totalExpenses)})
          </span>
        </div>

      </div>

      {/* Itemized Transactions Table for Audit */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-stone-100 dark:border-stone-800 text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Daftar Transaksi Lunas yang Masuk ke Perhitungan Omzet:</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">No. Order</th>
                <th className="py-3 px-4">Tanggal Lunas</th>
                <th className="py-3 px-4">Pembeli</th>
                <th className="py-3 px-4">Barang Terjual</th>
                <th className="py-3 px-4 text-right">Nilai Jual</th>
                <th className="py-3 px-4 text-right">Modal HPP Snapshot</th>
                <th className="py-3 px-4 text-right">Estimasi Laba Kotor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
              {report.orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-400">
                    Tidak ada pesanan berstatus lunas simulasi pada periode ini. Lakukan simulasi pembayaran berhasil di storefront untuk melihat kalkulasi transaksi.
                  </td>
                </tr>
              ) : (
                report.orders.map((o) => {
                  let orderHPP = 0;
                  o.items.forEach((item) => {
                    orderHPP += (item.costPerBaseUnitSnapshot ?? 0) * item.baseQty * item.quantity;
                  });
                  const gross = (o.subtotal - o.discountTotal) - orderHPP;

                  return (
                    <tr key={o.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="py-3.5 px-4 font-bold text-stone-900 dark:text-stone-100">
                        {o.orderNumber}
                      </td>
                      <td className="py-3.5 px-4 text-stone-500 whitespace-nowrap">
                        {formatDateShort(o.paidAt || o.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-stone-700 dark:text-stone-300">
                        {o.customerSnapshot.name}
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 dark:text-stone-400 max-w-xs truncate">
                        {o.items.map((i) => `${i.quantity}x ${i.productNameSnapshot}`).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-stone-900 dark:text-stone-100 num-tabular">
                        {formatRupiah(o.subtotal - o.discountTotal)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-stone-500 num-tabular">
                        {formatRupiah(orderHPP)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-emerald-700 dark:text-emerald-400 num-tabular">
                        {formatRupiah(gross)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
