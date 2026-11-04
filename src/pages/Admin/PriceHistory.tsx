import React, { useState } from 'react';
import { TrendingUp, Plus, ArrowUpRight, ArrowDownRight, CheckCircle2 } from 'lucide-react';
import { storeService } from '../../services/storeService';
import { PriceHistory } from '../../types';
import { formatRupiah, formatDate } from '../../utils';

export const AdminPriceHistory: React.FC = () => {
  const [histories, setHistories] = useState<PriceHistory[]>(() => storeService.getPriceHistories());
  const products = storeService.getProducts();

  const [productId, setProductId] = useState(products[0]?.id || '');
  const [productName, setProductName] = useState(products[0]?.name || 'Telur Ayam Negeri');
  const [unitLabel, setUnitLabel] = useState('Per 1 Kilogram');
  const [oldPrice, setOldPrice] = useState<number>(29000);
  const [newPrice, setNewPrice] = useState<number>(28000);
  const [note, setNote] = useState('Pasokan peternak melimpah awal pekan');
  const [successMsg, setSuccessMsg] = useState(false);

  const refreshList = () => {
    setHistories(storeService.getPriceHistories());
  };

  const handleProductChange = (id: string) => {
    setProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setProductName(prod.name);
      setUnitLabel(`Per ${prod.baseUnit.label}`);
      setOldPrice(prod.saleOptions[0]?.price || 10000);
      setNewPrice(prod.saleOptions[0]?.price || 10000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || newPrice <= 0) return;

    storeService.addPriceHistory({
      productId,
      productName: productName.trim(),
      unitLabel: unitLabel.trim(),
      oldPrice: Number(oldPrice),
      newPrice: Number(newPrice),
      note: note.trim() || undefined,
    });

    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 2000);
    refreshList();
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Riwayat Dinamika Harga Pasar
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Data perubahan harga komoditas sembako yang ditampilkan pada kartu "Info Harga Hari Ini" di beranda storefront.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Form Add Movement (Left 5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-stone-100 dark:border-stone-800">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Input Perubahan Harga Komoditas
            </h3>
          </div>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Pembaruan harga berhasil disimpan ke Beranda!</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Pilih Produk Sembako Terkait
              </label>
              <select
                value={productId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Nama Komoditas Tampil *
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="misal: Telur Ayam Negeri / Minyak Goreng"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Label Satuan *
              </label>
              <input
                type="text"
                required
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="misal: Per 1 Kilogram / Kemasan Pouch 2L"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                  Harga Kemarin (Rp) *
                </label>
                <input
                  type="number"
                  required
                  value={oldPrice}
                  onChange={(e) => setOldPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                  Harga Hari Ini (Rp) *
                </label>
                <input
                  type="number"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Keterangan / Alasan Perubahan Harga
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="misal: Panen raya melimpah dari Pasar Induk"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs transition-colors"
            >
              Simpan & Tayangkan ke Beranda
            </button>
          </form>
        </div>

        {/* Table of Price Histories (Right 7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
          
          <div className="p-4 border-b border-stone-100 dark:border-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300">
            Riwayat Pembaruan Harga Pasar Terakhir:
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Komoditas</th>
                  <th className="py-3 px-4">Satuan</th>
                  <th className="py-3 px-4">Harga Lama → Baru</th>
                  <th className="py-3 px-4">Arah Fluktuasi</th>
                  <th className="py-3 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
                {histories.map((h) => (
                  <tr key={h.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                    <td className="py-3 px-4 font-bold text-stone-900 dark:text-stone-100">
                      {h.productName}
                    </td>
                    <td className="py-3 px-4 text-stone-500">
                      {h.unitLabel}
                    </td>
                    <td className="py-3 px-4 font-semibold num-tabular whitespace-nowrap">
                      {formatRupiah(h.oldPrice)} → <strong>{formatRupiah(h.newPrice)}</strong>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-bold">
                      {h.changeDirection === 'down' ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          <span>Turun {formatRupiah(h.changeAmount)}</span>
                        </span>
                      ) : (
                        <span className="text-amber-600 flex items-center gap-1">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>Naik {formatRupiah(h.changeAmount)}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-stone-500 max-w-xs truncate text-[11px]">
                      {h.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>

      </div>

    </div>
  );
};
