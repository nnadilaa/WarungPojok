import React, { useState } from 'react';
import { Users, Search, ShoppingBag, DollarSign, Calendar, Phone, Mail } from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah, formatDate } from '../../utils';

export const AdminCustomers: React.FC = () => {
  const [customers] = useState(() => storeService.getCustomers());
  const [search, setSearch] = useState('');

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  const totalSpentAll = customers.reduce((sum, c) => sum + c.totalSpent, 0);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
            Data Pelanggan & Warga Toko
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Daftar pelanggan terdaftar dan akumulasi transaksi belanja sembako.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-500">Total Pelanggan Terdaftar</span>
            <div className="text-2xl font-black text-stone-900 dark:text-stone-100 num-tabular mt-1">
              {customers.length} Orang
            </div>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-500">Total Akumulasi Belanja</span>
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 num-tabular mt-1">
              {formatRupiah(totalSpentAll)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-500">Rata-rata Belanja / Warga</span>
            <div className="text-2xl font-black text-sky-700 dark:text-sky-400 num-tabular mt-1">
              {formatRupiah(customers.length > 0 ? totalSpentAll / customers.length : 0)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau nomor HP pelanggan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600"
          />
        </div>

        {/* Table View */}
        {filtered.length === 0 ? (
          <p className="text-xs text-stone-400 py-8 text-center">
            Tidak ada data pelanggan yang cocok dengan pencarian.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-100 dark:border-stone-800/80 text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                  <th className="pb-3 font-bold">Pelanggan</th>
                  <th className="pb-3 font-bold">Kontak</th>
                  <th className="pb-3 font-bold">Bergabung</th>
                  <th className="pb-3 font-bold">Pesanan</th>
                  <th className="pb-3 font-bold text-right">Total Belanja Lunas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/60">
                {filtered.map((c) => (
                  <tr key={c.uid} className="hover:bg-stone-50/70 dark:hover:bg-stone-800/40 transition-colors">
                    <td className="py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold flex items-center justify-center text-xs shrink-0">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-extrabold text-stone-900 dark:text-stone-100 block">
                            {c.name}
                          </span>
                          <span className="text-[10px] text-stone-400">
                            ID: {c.uid.substring(0, 12)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 text-stone-600 dark:text-stone-300">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Mail className="w-3 h-3 text-stone-400" />
                          <span>{c.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
                          <Phone className="w-3 h-3 text-stone-400" />
                          <span>{c.phone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 text-stone-500 text-[11px]">
                      {formatDate(c.joinedDate)}
                    </td>
                    <td className="py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-bold text-[11px] num-tabular">
                        {c.totalOrders} Pesanan
                      </span>
                    </td>
                    <td className="py-3.5 text-right font-black text-emerald-700 dark:text-emerald-400 num-tabular text-sm">
                      {formatRupiah(c.totalSpent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
