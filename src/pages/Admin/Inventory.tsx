import React, { useState } from 'react';
import { 
  Boxes, 
  ArrowDownLeft, 
  ArrowUpRight, 
  SlidersHorizontal, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  Clock
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatDate } from '../../utils';
import { StockMovementType } from '../../types';

export const AdminInventory: React.FC = () => {
  const [products, setProducts] = useState(() => storeService.getProducts());
  const [movements, setMovements] = useState(() => storeService.getStockMovements());
  const [activeTab, setActiveTab] = useState<'movements' | 'in' | 'out' | 'adjust'>('movements');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form states
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [qtyInput, setQtyInput] = useState<number>(10);
  const [reasonInput, setReasonInput] = useState('');
  const [actorInput, setActorInput] = useState('Ibu Rahmawati (Admin)');

  const refreshData = () => {
    setProducts(storeService.getProducts());
    setMovements(storeService.getStockMovements());
  };

  const handleStockIn = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!selectedProductId || qtyInput <= 0) return;

    const success = storeService.receiveStock(
      selectedProductId,
      Number(qtyInput),
      reasonInput.trim() || 'Barang masuk supplier/pasar',
      actorInput.trim()
    );

    if (success) {
      setFeedback({ type: 'success', message: 'Stok barang masuk berhasil dicatat ke sistem fisik.' });
      setQtyInput(10);
      setReasonInput('');
      refreshData();
    } else {
      setFeedback({ type: 'error', message: 'Gagal mencatat barang masuk.' });
    }
  };

  const handleStockOut = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!selectedProductId || qtyInput <= 0) return;

    const res = storeService.manualOutStock(
      selectedProductId,
      Number(qtyInput),
      reasonInput.trim() || 'Barang rusak / kadaluarsa',
      actorInput.trim()
    );

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setQtyInput(1);
      setReasonInput('');
      refreshData();
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  const handleStockAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!selectedProductId) return;

    const success = storeService.adjustStock(
      selectedProductId,
      Number(qtyInput),
      reasonInput.trim() || 'Penyesuaian stok opname fisik',
      actorInput.trim()
    );

    if (success) {
      setFeedback({ type: 'success', message: 'Penyesuaian stok opname berhasil disimpan.' });
      refreshData();
    } else {
      setFeedback({ type: 'error', message: 'Stok baru tidak boleh lebih kecil dari kuantitas yang sedang direservasi pesanan pending.' });
    }
  };

  const getMovementBadge = (type: StockMovementType) => {
    switch (type) {
      case 'purchase_in':
        return <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">Barang Masuk (+)</span>;
      case 'manual_out':
        return <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-800 font-bold text-[10px]">Barang Keluar (-)</span>;
      case 'adjustment':
        return <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold text-[10px]">Opname Fisik</span>;
      case 'reserve':
        return <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px]">Reservasi Checkout</span>;
      case 'release':
        return <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-[10px]">Pelepasan Reservasi</span>;
      case 'sale_commit':
        return <span className="px-2 py-0.5 rounded-md bg-stone-200 text-stone-800 font-bold text-[10px]">Penjualan Lunas (-)</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Persediaan & Pergerakan Stok
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Kelola stok fisik toko, catat barang masuk/keluar, dan pantau jejak audit mutasi stok secara atomik.
        </p>
      </div>

      {feedback && (
        <div className={`p-3.5 rounded-2xl text-xs font-semibold border flex items-center gap-2 wp-fade-in ${
          feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 overflow-x-auto">
        {[
          { id: 'movements', label: 'Riwayat Mutasi Stok (Audit Trail)', icon: FileText },
          { id: 'in', label: 'Catat Barang Masuk', icon: ArrowDownLeft },
          { id: 'out', label: 'Catat Barang Keluar Manual', icon: ArrowUpRight },
          { id: 'adjust', label: 'Penyesuaian Opname Fisik', icon: SlidersHorizontal },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id as any);
              setFeedback(null);
            }}
            className={`pb-3 px-3 text-xs font-bold whitespace-nowrap wp-btn flex items-center gap-1.5 relative ${
              activeTab === tab.id
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            <span>{tab.label}</span>
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 wp-fade-in" />
            )}
          </button>
        ))}
      </div>

      {/* Tab 1: Audit Trail */}
      {activeTab === 'movements' && (
        <div key="movements" className="bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden wp-theme-surface wp-panel-enter">
          <div className="p-4 border-b border-stone-100 dark:border-stone-800 text-xs text-stone-500 flex justify-between items-center">
            <span>Menampilkan catatan perubahan stok riil:</span>
            <span className="font-bold text-stone-800 dark:text-stone-200">{movements.length} Pergerakan Tercatat</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Produk</th>
                  <th className="py-3 px-4">Jenis Peristiwa</th>
                  <th className="py-3 px-4">Perubahan Base</th>
                  <th className="py-3 px-4">Stok Fisik (Awal → Akhir)</th>
                  <th className="py-3 px-4">Stok Ditahan</th>
                  <th className="py-3 px-4">Keterangan / Alasan</th>
                  <th className="py-3 px-4">Pelaku</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-stone-400">
                      Belum ada catatan mutasi stok. Lakukan transaksi atau pencatatan barang masuk untuk melihat riwayat.
                    </td>
                  </tr>
                ) : (
                  movements.map((mov) => (
                    <tr key={mov.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="py-3 px-4 whitespace-nowrap text-stone-500">
                        {formatDate(mov.createdAt)}
                      </td>
                      <td className="py-3 px-4 font-bold text-stone-900 dark:text-stone-100">
                        {mov.productName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getMovementBadge(mov.movementType)}
                      </td>
                      <td className="py-3 px-4 font-bold num-tabular">
                        <span className={mov.quantityBase > 0 ? 'text-emerald-600' : mov.quantityBase < 0 ? 'text-red-600' : 'text-stone-500'}>
                          {mov.quantityBase > 0 ? `+${mov.quantityBase}` : mov.quantityBase}
                        </span>
                      </td>
                      <td className="py-3 px-4 num-tabular text-stone-600 dark:text-stone-300">
                        {mov.beforeOnHand} → <strong className="text-stone-900 dark:text-stone-100">{mov.afterOnHand}</strong>
                      </td>
                      <td className="py-3 px-4 num-tabular text-stone-500">
                        {mov.beforeReserved} → {mov.afterReserved}
                      </td>
                      <td className="py-3 px-4 text-stone-600 dark:text-stone-300 max-w-xs truncate">
                        {mov.reason}
                      </td>
                      <td className="py-3 px-4 text-stone-400 whitespace-nowrap text-[11px]">
                        {mov.actorName}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Barang Masuk (purchase_in) */}
      {activeTab === 'in' && (
        <div key="in" className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs max-w-xl space-y-4 text-xs wp-theme-surface wp-panel-enter">
          <div className="flex items-center gap-2 pb-2 border-b border-stone-100 dark:border-stone-800">
            <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Formulir Pencatatan Barang Masuk (Restock)
            </h3>
          </div>

          <form onSubmit={handleStockIn} className="space-y-4">
            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Pilih Produk Sembako *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stok Fisik Saat Ini: {p.onHandQtyBase} {p.baseUnit.label})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Jumlah Barang Masuk (Kuantitas Satuan Dasar) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={qtyInput}
                onChange={(e) => setQtyInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Sumber Barang / Catatan Pembelian
              </label>
              <input
                type="text"
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="misal: Kulakan dari Pasar Induk Kramat Jati / Supplier Agen"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs wp-btn"
            >
              Simpan Barang Masuk
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Barang Keluar Manual (manual_out) */}
      {activeTab === 'out' && (
        <div key="out" className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs max-w-xl space-y-4 text-xs wp-theme-surface wp-panel-enter">
          <div className="flex items-center gap-2 pb-2 border-b border-stone-100 dark:border-stone-800">
            <ArrowUpRight className="w-5 h-5 text-red-600" />
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Formulir Barang Keluar Manual (Rusak / Kadaluarsa)
            </h3>
          </div>

          <form onSubmit={handleStockOut} className="space-y-4">
            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Pilih Produk Sembako *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              >
                {products.map((p) => {
                  const avail = p.onHandQtyBase - p.reservedQtyBase;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} (Tersedia: {avail} {p.baseUnit.label}, Ditahan: {p.reservedQtyBase})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Jumlah Pengurangan (Satuan Dasar) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={qtyInput}
                onChange={(e) => setQtyInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              />
              <span className="text-[10px] text-stone-400 mt-1 block">
                * Sistem mencegah pengurangan jika memotong stok yang sedang ditahan oleh pesanan pending.
              </span>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Alasan Pengeluaran *
              </label>
              <input
                type="text"
                required
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="misal: Telur pecah saat pemindahan / Kemasan bocor"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-xs wp-btn"
            >
              Catat Barang Keluar
            </button>
          </form>
        </div>
      )}

      {/* Tab 4: Opname Adjustment */}
      {activeTab === 'adjust' && (
        <div key="adjust" className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs max-w-xl space-y-4 text-xs wp-theme-surface wp-panel-enter">
          <div className="flex items-center gap-2 pb-2 border-b border-stone-100 dark:border-stone-800">
            <SlidersHorizontal className="w-5 h-5 text-purple-600" />
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Penyesuaian Stok Opname Fisik
            </h3>
          </div>

          <form onSubmit={handleStockAdjust} className="space-y-4">
            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Pilih Produk Sembako *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  const p = products.find((prod) => prod.id === e.target.value);
                  if (p) setQtyInput(p.onHandQtyBase);
                }}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Tercatat Saat Ini: {p.onHandQtyBase} {p.baseUnit.label})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Nilai Stok Fisik Nyata Hasil Hitung Opname *
              </label>
              <input
                type="number"
                min="0"
                required
                value={qtyInput}
                onChange={(e) => setQtyInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Alasan Penyesuaian
              </label>
              <input
                type="text"
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="misal: Selisih timbangan mingguan / Rekap stok akhir pekan"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl shadow-xs wp-btn"
            >
              Simpan Hasil Opname
            </button>
          </form>
        </div>
      )}

    </div>
  );
};
