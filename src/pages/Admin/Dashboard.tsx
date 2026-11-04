import React from 'react';
import { Link } from 'react-router-dom';
import { 
  DollarSign, 
  ShoppingBag, 
  AlertTriangle, 
  TrendingUp, 
  ArrowUpRight, 
  Boxes, 
  PlusCircle, 
  Receipt,
  ChevronRight,
  Package
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah, formatDate } from '../../utils';

export const AdminDashboard: React.FC = () => {
  const financial = storeService.getFinancialReport();
  const allOrders = storeService.getOrders();
  const allProducts = storeService.getProducts();

  // Low stock products (available stock <= 10 base units)
  const lowStockProducts = allProducts.filter((p) => {
    const avail = p.onHandQtyBase - p.reservedQtyBase;
    return avail <= 10;
  });

  const recentOrders = allOrders.slice(0, 5);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Ringkasan Operasional Toko
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Semua angka dihitung dari transaksi pesanan yang telah berstatus lunas simulasi dan mutasi stok fisik.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Omzet */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Pendapatan / Omzet</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 num-tabular">
            {formatRupiah(financial.totalRevenue)}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold">
            Dari {financial.orderCount} pesanan lunas simulasi
          </p>
        </div>

        {/* Laba Kotor & HPP */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Laba Kotor (Gross)</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 num-tabular">
            {formatRupiah(financial.grossProfit)}
          </div>
          <p className="text-[11px] text-stone-400">
            HPP Modal: {formatRupiah(financial.totalHPP)}
          </p>
        </div>

        {/* Pengeluaran Operasional */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Pengeluaran Toko</span>
            <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 num-tabular">
            {formatRupiah(financial.totalExpenses)}
          </div>
          <p className="text-[11px] text-stone-400">
            Listrik, plastik, kurir, dll.
          </p>
        </div>

        {/* Estimasi Laba Bersih */}
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-emerald-300 dark:border-emerald-800/80 shadow-xs space-y-2 bg-emerald-50/30 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 font-bold">
            <span>Estimasi Laba Bersih</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-300 num-tabular">
            {formatRupiah(financial.netEstimatedProfit)}
          </div>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
            Laba Kotor - Pengeluaran
          </p>
        </div>

      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/admin/persediaan"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200 dark:border-stone-800 hover:border-emerald-600 text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2 transition-all shadow-2xs"
        >
          <Boxes className="w-4 h-4 text-emerald-600" />
          <span>Catat Barang Masuk</span>
        </Link>
        <Link
          to="/admin/produk"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200 dark:border-stone-800 hover:border-emerald-600 text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2 transition-all shadow-2xs"
        >
          <PlusCircle className="w-4 h-4 text-emerald-600" />
          <span>Tambah Produk Baru</span>
        </Link>
        <Link
          to="/admin/pengeluaran"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200 dark:border-stone-800 hover:border-emerald-600 text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2 transition-all shadow-2xs"
        >
          <Receipt className="w-4 h-4 text-emerald-600" />
          <span>Catat Pengeluaran</span>
        </Link>
        <Link
          to="/admin/pesanan"
          className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200 dark:border-stone-800 hover:border-emerald-600 text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2 transition-all shadow-2xs"
        >
          <ShoppingBag className="w-4 h-4 text-emerald-600" />
          <span>Kelola Pesanan Warga</span>
        </Link>
      </div>

      {/* Two Column Section: Recent Orders & Low Stock Warning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Recent Orders (Left 7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Pesanan Terbaru
            </h3>
            <Link to="/admin/pesanan" className="text-xs font-semibold text-emerald-700 hover:underline">
              Semua Pesanan →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-xs text-stone-400 py-6 text-center">
              Belum ada pesanan yang masuk ke toko.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
              {recentOrders.map((order) => (
                <div key={order.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 dark:text-stone-100">
                        {order.orderNumber}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        order.paymentStatus === 'paid_simulated'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : order.paymentStatus === 'pending'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                      }`}>
                        {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {order.customerSnapshot.name} • {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                      {formatRupiah(order.grandTotal)}
                    </span>
                    <Link
                      to={`/admin/pesanan`}
                      className="block text-[11px] text-emerald-700 font-semibold hover:underline"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alerts (Right 5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                Peringatan Stok Menipis
              </h3>
            </div>
            <Link to="/admin/persediaan" className="text-xs font-semibold text-emerald-700 hover:underline">
              Kelola Stok →
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-stone-400 py-6 text-center">
              Semua stok fisik saat ini aman di atas batas minimum.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
              {lowStockProducts.map((prod) => {
                const avail = prod.onHandQtyBase - prod.reservedQtyBase;
                return (
                  <div key={prod.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {prod.name}
                      </h4>
                      <p className="text-[11px] text-stone-400">
                        Fisik: {prod.onHandQtyBase} • Ditahan: {prod.reservedQtyBase}
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 font-bold text-xs shrink-0 num-tabular">
                      Sisa {avail} {prod.baseUnit.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
