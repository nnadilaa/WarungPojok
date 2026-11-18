import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  AlertTriangle, 
  XCircle, 
  Boxes, 
  Plus, 
  CheckCircle2, 
  RefreshCw, 
  ChevronRight, 
  DollarSign, 
  Package, 
  X, 
  Check, 
  Truck
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah } from '../../utils';
import { Product } from '../../types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';

interface LowStockAlertProps {
  onInventoryChanged?: () => void;
  className?: string;
}

export const LowStockAlert: React.FC<LowStockAlertProps> = ({ 
  onInventoryChanged, 
  className = '' 
}) => {
  const [data, setData] = useState(() => storeService.getLowStockSummary());
  const [activeFilter, setActiveFilter] = useState<'all' | 'out' | 'low'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Quick Restock Modal State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockSupplier, setRestockSupplier] = useState<string>('Kulakan Pasar Induk');
  const [restockSuccess, setRestockSuccess] = useState<string | null>(null);

  const { shouldRender: shouldRenderRestock, isClosing: isRestockClosing } = useAnimatedPresence(!!selectedProduct, 190);

  useEffect(() => {
    if (selectedProduct) {
      setModalProduct(selectedProduct);
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (!selectedProduct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !restockSuccess) setSelectedProduct(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProduct, restockSuccess]);

  const refreshData = () => {
    setIsRefreshing(true);
    const updated = storeService.getLowStockSummary();
    setData(updated);
    setTimeout(() => setIsRefreshing(false), 300);
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleOpenRestock = (product: Product, suggestedQty: number) => {
    setSelectedProduct(product);
    setRestockQty(Math.max(suggestedQty, 5));
    setRestockSupplier('Kulakan Pasar Induk');
    setRestockSuccess(null);
  };

  const handleConfirmRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || restockQty <= 0) return;

    const success = storeService.receiveStock(
      selectedProduct.id,
      restockQty,
      `Restok cepat dashboard: ${restockSupplier}`,
      'Admin Toko'
    );

    if (success) {
      setRestockSuccess(`Berhasil menambah ${restockQty} ${selectedProduct.baseUnit.label} ke ${selectedProduct.name}!`);
      refreshData();
      if (onInventoryChanged) {
        onInventoryChanged();
      }

      setTimeout(() => {
        setSelectedProduct(null);
        setRestockSuccess(null);
      }, 1200);
    }
  };

  // Filter items
  const filteredItems = data.items.filter((item) => {
    if (activeFilter === 'out') return item.isOut;
    if (activeFilter === 'low') return item.isLow;
    return true;
  });

  return (
    <>
      <div className={`bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 ${className}`}>
        
        {/* 1. Header with Status Pulse and Action Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800/80">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold shadow-2xs ${
              data.outOfStockCount > 0
                ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400'
                : data.totalBelowThreshold > 0
                ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400'
                : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
            }`}>
              {data.outOfStockCount > 0 ? (
                <XCircle className="w-5 h-5" />
              ) : data.totalBelowThreshold > 0 ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
                  Peringatan Batas Reorder Stok
                </h3>
                {data.totalBelowThreshold > 0 ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 animate-pulse">
                    {data.totalBelowThreshold} Perlu Restok
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Semua Stok Aman
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-400 mt-0.5">
                Daftar sembako dengan persediaan fisik di bawah ambang batas minimum
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={refreshData}
              title="Perbarui data inventaris"
              className={`p-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 transition-colors ${
                isRefreshing ? 'animate-spin text-emerald-600' : ''
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <Link
              to="/admin/persediaan"
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
            >
              <span>Kelola Gudang</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 2. Mini KPI Metric Summary Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Card 1: Total Below Threshold */}
          <div className="p-3.5 rounded-2xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-100 dark:border-stone-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                Total Perlu Restok
              </span>
              <span className="text-xl font-black text-stone-900 dark:text-stone-100 num-tabular">
                {data.totalBelowThreshold} <span className="text-xs font-medium text-stone-400">item</span>
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-stone-200/60 dark:bg-stone-700/60 flex items-center justify-center text-stone-600 dark:text-stone-300">
              <Boxes className="w-4 h-4" />
            </div>
          </div>

          {/* Card 2: Critical Out of Stock */}
          <div className="p-3.5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                Stok Habis (0)
              </span>
              <span className="text-xl font-black text-rose-700 dark:text-rose-300 num-tabular">
                {data.outOfStockCount} <span className="text-xs font-medium text-rose-400">kritis</span>
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-300">
              <XCircle className="w-4 h-4" />
            </div>
          </div>

          {/* Card 3: Estimated Restock Budget */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">
                Estimasi Modal Restok
              </span>
              <span className="text-base sm:text-lg font-black text-emerald-900 dark:text-emerald-300 num-tabular">
                {formatRupiah(data.totalRestockCost)}
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* 3. Filter Tabs (If items exist) */}
        {data.totalBelowThreshold > 0 && (
          <div className="flex items-center gap-1.5 p-1 bg-stone-100 dark:bg-stone-800/60 rounded-2xl text-xs font-bold w-fit">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeFilter === 'all'
                  ? 'bg-white dark:bg-[#15201d] text-stone-900 dark:text-stone-100 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              Semua ({data.totalBelowThreshold})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('out')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeFilter === 'out'
                  ? 'bg-white dark:bg-[#15201d] text-rose-700 dark:text-rose-400 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              Habis Kritis ({data.outOfStockCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('low')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeFilter === 'low'
                  ? 'bg-white dark:bg-[#15201d] text-amber-700 dark:text-amber-400 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              Menipis ({data.lowStockCount})
            </button>
          </div>
        )}

        {/* 4. Items List Below Reorder Threshold */}
        {filteredItems.length > 0 ? (
          <div className="divide-y divide-stone-100 dark:divide-stone-800/80">
            {filteredItems.map((item) => {
              const p = item.product;
              return (
                <div
                  key={p.id}
                  className="py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50/50 dark:hover:bg-stone-800/30 px-2 rounded-2xl transition-colors"
                >
                  {/* Left: Product Thumbnail & Details */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={p.imageUrls[0]}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0 bg-stone-100"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 truncate">
                          {p.name}
                        </h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          item.isOut
                            ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {item.isOut ? 'Habis (0)' : 'Menipis'}
                        </span>
                      </div>

                      {/* Stock Breakdown: Fisik vs Ditahan Order */}
                      <div className="flex items-center gap-2 text-[11px] text-stone-400 mt-1 flex-wrap">
                        <span>Fisik: <strong className="text-stone-700 dark:text-stone-300">{item.onHandQty}</strong></span>
                        <span>•</span>
                        <span>Ditahan: <strong className="text-amber-600">{item.reservedQty}</strong></span>
                        <span>•</span>
                        <span>Batas Reorder: <strong className="text-stone-700 dark:text-stone-300">{item.threshold} {p.baseUnit.label}</strong></span>
                      </div>

                      {/* Visual Bar vs Threshold */}
                      <div className="mt-1.5 flex items-center gap-2 max-w-xs">
                        <div className="flex-1 bg-stone-100 dark:bg-stone-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              item.isOut 
                                ? 'bg-red-500 w-0' 
                                : item.percentOfThreshold <= 30 
                                ? 'bg-red-500' 
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${item.percentOfThreshold}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-stone-400 shrink-0">
                          {item.availableQty} / {item.threshold}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Deficit note & Quick Restock Button */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100 dark:border-stone-800">
                    <div className="text-left sm:text-right">
                      <div className="text-xs font-bold text-rose-700 dark:text-rose-400">
                        Defisit: {item.deficit} {p.baseUnit.label}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        Est. Modal: {formatRupiah(item.estimatedRestockCost)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenRestock(p, item.deficit)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Restok</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Celebratory Clean Empty State when 0 items below threshold */
          <div className="py-8 text-center max-w-sm mx-auto space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto shadow-2xs">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Persediaan Sembako Masih Aman
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              Seluruh komoditas toko saat ini memiliki stok fisik di atas ambang batas reorder minimum.
            </p>
          </div>
        )}

        {/* 5. Footer Quick Link to Stock Movements */}
        <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span className="text-[11px] text-stone-400">
            Perhitungan stok tersedia: <em>Stok Fisik − Stok Ditahan Pesanan (Reserved)</em>
          </span>
          <Link
            to="/admin/stok/masuk"
            className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Formulir Penerimaan Barang Masuk Lengkap →</span>
          </Link>
        </div>

      </div>

      {/* Quick Restock Modal Dialog */}
      {shouldRenderRestock && modalProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs ${
            isRestockClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
          }`}
        >
          <div 
            className="fixed inset-0 -z-10" 
            onClick={() => !restockSuccess && !isRestockClosing && setSelectedProduct(null)} 
          />

          <div
            className={`w-full max-w-md bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-4 wp-theme-surface ${
              isRestockClosing ? 'wp-modal-exit' : 'wp-modal-enter'
            }`}
          >
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 flex items-center justify-center font-bold">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
                    Restok Cepat Komoditas
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    Tambah stok fisik barang masuk dari supplier
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Tutup dialog restok"
                className="w-7 h-7 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-500 flex items-center justify-center hover:bg-stone-200 wp-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Product Summary */}
            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/80 dark:border-stone-700 flex items-center gap-3">
              <img
                src={modalProduct.imageUrls[0]}
                alt={modalProduct.name}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-stone-200 dark:border-stone-700"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 truncate">
                  {modalProduct.name}
                </h4>
                <p className="text-[11px] text-stone-500">
                  Stok Fisik Saat Ini: <strong>{modalProduct.onHandQtyBase} {modalProduct.baseUnit.label}</strong> (Batas: {modalProduct.reorderThreshold ?? 15})
                </p>
              </div>
            </div>

            {/* Success feedback */}
            {restockSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="font-bold">{restockSuccess}</span>
              </div>
            ) : (
              /* Restock Form */
              <form onSubmit={handleConfirmRestock} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Jumlah Barang Masuk ({modalProduct.baseUnit.label})
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={restockQty}
                    onChange={(e) => setRestockQty(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                    required
                  />
                  <span className="text-[10px] text-stone-400 mt-0.5 block">
                    Stok baru setelah masuk: <strong>{modalProduct.onHandQtyBase + restockQty} {modalProduct.baseUnit.label}</strong>
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                    Sumber Pembelian / Supplier
                  </label>
                  <input
                    type="text"
                    value={restockSupplier}
                    onChange={(e) => setRestockSupplier(e.target.value)}
                    placeholder="cth: Pasar Induk Kramat Jati / Agen Sembako"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                    required
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-bold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm wp-btn"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Konfirmasi Tambah Stok</span>
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
};
