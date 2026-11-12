import React, { useState } from 'react';
import { 
  DollarSign, 
  ShoppingBag, 
  Package, 
  Users, 
  Receipt, 
  TrendingUp, 
  Calendar,
  Sparkles
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah } from '../../utils';
import { KpiCard } from '../../components/admin/KpiCard';
import { SalesRevenueChart } from '../../components/admin/SalesRevenueChart';
import { CategoryDonutChart } from '../../components/admin/CategoryDonutChart';
import { TopProductsTable } from '../../components/admin/TopProductsTable';
import { RecentOrdersTable } from '../../components/admin/RecentOrdersTable';
import { LowStockAlert } from '../../components/admin/LowStockAlert';
import { QuickActions } from '../../components/admin/QuickActions';

export const AdminDashboard: React.FC = () => {
  const [period, setPeriod] = useState<'today' | '7d' | '30d' | 'month' | 'all'>('7d');
  const [inventoryVersion, setInventoryVersion] = useState(0);

  // Load real database analytics based on selected period and inventory changes
  const analytics = React.useMemo(() => {
    return storeService.getDashboardAnalytics(period);
  }, [period, inventoryVersion]);

  return (
    <div className="space-y-7 w-full max-w-full">
      
      {/* Top Header: Title, Subtitle, and Date Range Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Ringkasan aktivitas dan performa WarungPojok
          </p>
        </div>

        {/* Date Range Selector Pills with wrap safety */}
        <div className="flex items-center gap-1.5 p-1.5 bg-white dark:bg-[#15201d] rounded-2xl border border-stone-200/90 dark:border-stone-800 shadow-2xs self-start md:self-auto flex-wrap">
          <div className="px-2 py-1 text-[11px] font-bold text-stone-400 flex items-center gap-1.5 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            <span>Periode:</span>
          </div>

          <button
            type="button"
            onClick={() => setPeriod('today')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              period === 'today'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            Hari Ini
          </button>

          <button
            type="button"
            onClick={() => setPeriod('7d')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              period === '7d'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            7 Hari
          </button>

          <button
            type="button"
            onClick={() => setPeriod('30d')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              period === '30d'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            30 Hari
          </button>

          <button
            type="button"
            onClick={() => setPeriod('month')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              period === 'month'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            Bulan Ini
          </button>

          <button
            type="button"
            onClick={() => setPeriod('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              period === 'all'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            Semua
          </button>
        </div>
      </div>

      {/* GROUP 1: PRIMARY KPI CARDS (4 Cards on Desktop) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-stone-500 uppercase tracking-wider px-1">
          <span>Metrik Utama Aktivitas Toko</span>
          <span className="text-[10px] text-stone-400 font-semibold lowercase">
            berdasarkan pesanan lunas simulasi
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Total Pendapatan */}
          <KpiCard
            title="Total Pendapatan"
            value={formatRupiah(analytics.revenue)}
            growth={analytics.prevRevenue > 0 ? analytics.revenueGrowth : undefined}
            subtitle={`Dari ${analytics.orders} pesanan lunas`}
            icon={DollarSign}
            colorTheme="emerald"
            sparklinePoints={[20, 32, 28, 45, 52, 60, 75]}
          />

          {/* 2. Total Pesanan */}
          <KpiCard
            title="Total Pesanan"
            value={`${analytics.orders}`}
            growth={analytics.prevOrders > 0 ? analytics.orderGrowth : undefined}
            subtitle="Pesanan berstatus lunas"
            icon={ShoppingBag}
            colorTheme="sky"
            sparklinePoints={[12, 18, 15, 22, 26, 30, 38]}
          />

          {/* 3. Total Produk */}
          <KpiCard
            title="Total Produk"
            value={`${analytics.totalProducts}`}
            subtitle={`${analytics.inventory.safeStock.length} produk stok aman`}
            icon={Package}
            colorTheme="purple"
            sparklinePoints={[10, 10, 11, 11, 12, 12, analytics.totalProducts]}
          />

          {/* 4. Total Pelanggan */}
          <KpiCard
            title="Total Pelanggan"
            value={`${analytics.totalCustomers}`}
            subtitle="Akun warga terdaftar"
            icon={Users}
            colorTheme="amber"
            sparklinePoints={[3, 4, 5, 5, 6, 7, analytics.totalCustomers]}
          />
        </div>
      </div>

      {/* GROUP 2: FINANCIAL SUMMARY (2 Wide Cards on Desktop, Generous Space) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-stone-500 uppercase tracking-wider px-1">
          <span>Ringkasan Keuangan & Laba Bersih</span>
          <span className="text-[10px] text-stone-400 font-semibold">
            Snapshot HPP Modal: {formatRupiah(analytics.totalHPP)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Total Pengeluaran */}
          <KpiCard
            title="Total Pengeluaran Toko"
            value={formatRupiah(analytics.totalExpenses)}
            subtitle="Biaya operasional, listrik, air & plastik kemasan"
            icon={Receipt}
            colorTheme="rose"
            sparklinePoints={[25, 20, 30, 15, 35, 20, 25]}
          />

          {/* Estimasi Laba Bersih */}
          <KpiCard
            title="Estimasi Laba Bersih"
            value={formatRupiah(analytics.netProfit)}
            subtitle={`Laba Kotor (${formatRupiah(analytics.grossProfit)}) − Pengeluaran Toko`}
            icon={TrendingUp}
            colorTheme="teal"
            highlight={true}
            sparklinePoints={[15, 22, 26, 35, 42, 50, 65]}
          />
        </div>
      </div>

      {/* QUICK ACTIONS SECTION (3 Columns on Desktop, 2 on Tablet, 1 on Mobile) */}
      <QuickActions />

      {/* CHARTS SECTION (Generous 2-Column Grid on 2XL Screens, Cleanly Stacked on Laptop 100% Zoom) */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 items-stretch">
        
        {/* Sales & Revenue Chart (7 Columns on 2XL) */}
        <div className="2xl:col-span-7 min-w-0">
          <SalesRevenueChart
            data={analytics.chartData}
            period={period}
            onPeriodChange={(newP) => setPeriod(newP)}
            totalRevenue={analytics.revenue}
            growth={analytics.prevRevenue > 0 ? analytics.revenueGrowth : undefined}
          />
        </div>

        {/* Sales by Category Donut Chart (5 Columns on 2XL) */}
        <div className="2xl:col-span-5 min-w-0">
          <CategoryDonutChart
            data={analytics.categorySales}
            totalSales={analytics.totalCategorySales}
          />
        </div>

      </div>

      {/* LOWER DASHBOARD SECTIONS: Top Products & Recent Orders */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 items-start">
        
        {/* Top Products (5 Columns on 2XL) */}
        <div className="2xl:col-span-5 min-w-0">
          <TopProductsTable products={analytics.topProducts} />
        </div>

        {/* Recent Orders Table (7 Columns on 2XL) */}
        <div className="2xl:col-span-7 min-w-0">
          <RecentOrdersTable orders={analytics.recentOrders} />
        </div>

      </div>

      {/* LOW STOCK ALERT & INVENTORY REORDER SECTION */}
      <div className="w-full min-w-0">
        <LowStockAlert
          onInventoryChanged={() => setInventoryVersion((v) => v + 1)}
        />
      </div>

    </div>
  );
};
