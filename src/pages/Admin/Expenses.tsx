import React, { useState } from 'react';
import { DollarSign, Plus, Trash2, Calendar, Receipt, CheckCircle2 } from 'lucide-react';
import { storeService } from '../../services/storeService';
import { Expense } from '../../types';
import { formatRupiah, formatDateShort } from '../../utils';

export const AdminExpenses: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>(() => storeService.getExpenses());

  const [category, setCategory] = useState('Operasional');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number>(50000);
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const refreshExpenses = () => {
    setExpenses(storeService.getExpenses());
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0) return;

    storeService.addExpense({
      category,
      description: description.trim(),
      amount: Number(amount),
      expenseDate: new Date(expenseDate).toISOString(),
      note: note.trim() || undefined,
      createdBy: 'Admin Toko',
    });

    setDescription('');
    setAmount(50000);
    setNote('');
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
    refreshExpenses();
  };

  const handleDeleteExpense = (id: string, desc: string) => {
    if (window.confirm(`Hapus catatan pengeluaran "${desc}"?`)) {
      storeService.deleteExpense(id);
      refreshExpenses();
    }
  };

  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          Catatan Pengeluaran Operasional
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Pencatatan biaya operasional toko sembako untuk perhitungan laba bersih riil pada laporan keuangan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Form Add Expense (Left 5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-stone-100 dark:border-stone-800">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
              Tambah Pengeluaran Baru
            </h3>
          </div>

          {savedSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Pengeluaran berhasil dicatat!</span>
            </div>
          )}

          <form onSubmit={handleAddExpense} className="space-y-3.5">
            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Kategori Pengeluaran *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none"
              >
                <option value="Operasional">Operasional Toko</option>
                <option value="Listrik & Air">Listrik & Air (PLN/PDAM)</option>
                <option value="Plastik & Kemasan">Plastik & Kemasan Ramah Lingkungan</option>
                <option value="Transportasi">Bahan Bakar & Transportasi Kurir</option>
                <option value="Perawatan">Perawatan Timbangan & Rak Toko</option>
                <option value="Lainnya">Biaya Tak Terduga Lainnya</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Deskripsi / Keperluan *
              </label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="misal: Beli tali rafia & kantong kresek warung"
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Nominal Biaya (Rp) *
              </label>
              <input
                type="number"
                min="1000"
                step="500"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                Tanggal Pengeluaran *
              </label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs transition-colors"
            >
              Simpan Pengeluaran
            </button>
          </form>
        </div>

        {/* Expenses Table (Right 7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
          
          <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs">
            <span className="text-stone-500 font-medium">
              Total Pengeluaran Tercatat:
            </span>
            <span className="text-base font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
              {formatRupiah(totalExpense)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Deskripsi</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-stone-400">
                      Belum ada catatan pengeluaran operasional.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="py-3 px-4 whitespace-nowrap text-stone-500">
                        {formatDateShort(exp.expenseDate)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-[10px] font-semibold text-stone-700 dark:text-stone-300">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-stone-900 dark:text-stone-100">
                        {exp.description}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                        {formatRupiah(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id, exp.description)}
                          className="p-1 rounded text-stone-400 hover:text-red-600"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>

      </div>

    </div>
  );
};
