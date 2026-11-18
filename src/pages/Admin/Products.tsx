import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Package, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  X, 
  Check, 
  Boxes, 
  Tag,
  Database,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { firebaseProductService, firebaseCategoryService } from '../../services/firebase';
import { Product, SaleOption, Category } from '../../types';
import { formatRupiah } from '../../utils';
import { useToast } from '../../contexts/ToastContext';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';

export const AdminProducts: React.FC = () => {
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>(() => storeService.getProducts());
  const [categories, setCategories] = useState<Category[]>(() => storeService.getCategories());
  const [loading, setLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const { shouldRender: shouldRenderModal, isClosing: isModalClosing } = useAnimatedPresence(isModalOpen, 190);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    categoryId: categories[0]?.id || 'sembako',
    brand: '',
    shortDescription: '',
    description: '',
    imageUrl: '',
    baseUnitCode: 'pcs',
    baseUnitLabel: 'Pcs',
    onHandQtyBase: 20,
    costPerBaseUnit: 5000,
    reorderThreshold: 15,
    isActive: true,
    isFeatured: false,
    isPromo: false,
    promoBadge: '',
    saleOptions: [
      { id: 'opt-single', label: '1 Satuan', baseQty: 1, price: 6500, isActive: true, sortOrder: 1 },
    ] as SaleOption[],
  });

  // Sinkronisasi realtime Firestore
  useEffect(() => {
    let isMounted = true;

    const unsubCategories = firebaseCategoryService.subscribeCategories(
      (fsCats) => {
        if (isMounted && fsCats.length > 0) {
          setCategories(fsCats);
        }
      },
      (err) => console.warn('Error subscribing categories:', err)
    );

    const unsubProducts = firebaseProductService.subscribeProducts(
      (fsProds) => {
        if (isMounted) {
          if (fsProds.length > 0) {
            setProducts(fsProds);
          }
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Error subscribing products:', err);
        if (isMounted) setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      unsubCategories();
      unsubProducts();
    };
  }, []);

  const refreshList = async () => {
    try {
      const prods = await firebaseProductService.getProducts();
      if (prods.length > 0) setProducts(prods);
    } catch {
      setProducts(storeService.getProducts());
    }
  };

  const handleSyncSeedToFirestore = async () => {
    if (!window.confirm('Migrasikan seluruh data produk dan kategori seed bawaan ke Firestore?\nOperasi ini bersifat idempoten (dokumen yang sudah ada tidak akan diduplikasi).')) {
      return;
    }

    setIsSyncing(true);
    try {
      const res = await storeService.syncSeedCatalogToFirestore();
      toast.success(
        `Migrasi selesai! Kategori: ${res.categories.imported} baru (${res.categories.skipped} dilewati) • Produk: ${res.products.imported} baru (${res.products.skipped} dilewati)`
      );
      await refreshList();
    } catch (err: any) {
      toast.error(`Gagal migrasi ke Firestore: ${err.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      categoryId: categories[0]?.id || 'sembako',
      brand: '',
      shortDescription: '',
      description: '',
      imageUrl: '',
      baseUnitCode: 'pcs',
      baseUnitLabel: 'Pcs',
      onHandQtyBase: 20,
      costPerBaseUnit: 5000,
      reorderThreshold: 15,
      isActive: true,
      isFeatured: false,
      isPromo: false,
      promoBadge: '',
      saleOptions: [
        { id: 'opt-1', label: '1 Satuan', baseQty: 1, price: 6500, isActive: true, sortOrder: 1 },
      ],
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = async (p: Product) => {
    setEditingProduct(p);
    let trueHpp = p.costPerBaseUnit;
    let trueThreshold = p.reorderThreshold ?? 15;

    // Ambil metadata HPP privat jika ada
    try {
      const privateMeta = await firebaseProductService.getPrivateProductMetadata(p.id);
      if (privateMeta) {
        trueHpp = privateMeta.costPerBaseUnit;
        trueThreshold = privateMeta.reorderThreshold;
      }
    } catch {
      // Abaikan fallback
    }

    setFormData({
      name: p.name,
      categoryId: p.categoryId,
      brand: p.brand || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      imageUrl: p.imageUrls[0] || '',
      baseUnitCode: p.baseUnit.code,
      baseUnitLabel: p.baseUnit.label,
      onHandQtyBase: p.onHandQtyBase,
      costPerBaseUnit: trueHpp,
      reorderThreshold: trueThreshold,
      isActive: p.isActive,
      isFeatured: !!p.isFeatured,
      isPromo: !!p.isPromo,
      promoBadge: p.promoBadge || '',
      saleOptions: [...p.saleOptions],
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Hapus produk "${name}" dari Firestore?`)) {
      try {
        await firebaseProductService.deleteProduct(id);
        storeService.deleteProduct(id);
        toast.success(`Produk "${name}" berhasil dihapus.`);
        await refreshList();
      } catch (err: any) {
        toast.error(`Gagal menghapus produk: ${err.message || 'Izin ditolak'}`);
      }
    }
  };

  const handleAddSaleOption = () => {
    const newId = `opt-${Date.now()}`;
    setFormData((prev) => ({
      ...prev,
      saleOptions: [
        ...prev.saleOptions,
        {
          id: newId,
          label: 'Paket Baru',
          baseQty: 1,
          price: 5000,
          isActive: true,
          sortOrder: prev.saleOptions.length + 1,
        },
      ],
    }));
  };

  const handleUpdateOption = (index: number, field: string, value: any) => {
    setFormData((prev) => {
      const nextOpts = [...prev.saleOptions];
      nextOpts[index] = { ...nextOpts[index], [field]: value };
      return { ...prev, saleOptions: nextOpts };
    });
  };

  const handleRemoveOption = (index: number) => {
    if (formData.saleOptions.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      saleOptions: prev.saleOptions.filter((_, i) => i !== index),
    }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      const payload = {
        id: editingProduct ? editingProduct.id : undefined,
        name: formData.name.trim(),
        categoryId: formData.categoryId,
        brand: formData.brand.trim() || undefined,
        shortDescription: formData.shortDescription.trim(),
        description: formData.description.trim(),
        imageUrls: formData.imageUrl.trim() ? [formData.imageUrl.trim()] : undefined,
        baseUnit: {
          code: formData.baseUnitCode.toLowerCase(),
          label: formData.baseUnitLabel,
          precision: 1,
        },
        onHandQtyBase: Number(formData.onHandQtyBase),
        costPerBaseUnit: Number(formData.costPerBaseUnit),
        reorderThreshold: Number(formData.reorderThreshold),
        isActive: formData.isActive,
        isFeatured: formData.isFeatured,
        isPromo: formData.isPromo,
        promoBadge: formData.promoBadge.trim() || undefined,
        saleOptions: formData.saleOptions,
      };

      await firebaseProductService.saveProduct(payload, !!editingProduct);
      storeService.saveProduct(payload);

      toast.success(
        editingProduct
          ? `Produk "${formData.name}" berhasil diperbarui di Firestore.`
          : `Produk "${formData.name}" berhasil ditambahkan ke Firestore.`
      );

      setIsModalOpen(false);
      await refreshList();
    } catch (err: any) {
      toast.error(`Gagal menyimpan produk: ${err.message || 'Izin ditolak'}`);
    }
  };

  const filtered = products.filter((p) => {
    const matchCat = selectedCategory === 'all' || p.categoryId === selectedCategory;
    const matchQ = p.name.toLowerCase().includes(search.toLowerCase()) || (p.brand && p.brand.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
            Manajemen Produk Sembako
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Atur katalog produk, harga modal (HPP), satuan fisik, dan harga paket hemat.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleSyncSeedToFirestore}
            disabled={isSyncing}
            className="px-3.5 py-2.5 rounded-xl border border-emerald-600/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-60"
            title="Migrasi data seed bawaan ke Firestore secara idempoten"
          >
            <Database className="w-4 h-4" />
            <span>{isSyncing ? 'Memigrasikan...' : 'Migrasi Seed ke Firestore'}</span>
          </button>

          <Link
            to="/admin/produk/tambah"
            className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Produk Baru</span>
          </Link>
        </div>
      </div>

      {/* Banner Firestore Kosong */}
      {products.length === 0 && !loading && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-bold">Basis Data Katalog Firestore Masih Kosong</p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                Belum ada produk tersimpan di Firestore. Klik tombol migrasi untuk mengisi 10 produk dan 7 kategori standar Warung Pojok secara idempoten.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSyncSeedToFirestore}
            disabled={isSyncing}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 transition-colors"
          >
            {isSyncing ? 'Memproses...' : 'Jalankan Migrasi Sekarang'}
          </button>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative text-xs">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk atau merek..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#15201d] text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#15201d] text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Produk</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Stok Fisik / Ditahan</th>
                <th className="py-3 px-4">Harga Modal (HPP Base)</th>
                <th className="py-3 px-4">Opsi Jual / Paket</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
              {filtered.map((prod) => (
                <tr key={prod.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={prod.imageUrls[0]}
                        alt={prod.name}
                        className="w-10 h-10 rounded-xl object-cover bg-stone-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-stone-900 dark:text-stone-100 block truncate max-w-xs">
                          {prod.name}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {prod.brand || 'Tanpa Merek'} • {prod.baseUnit.label}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-stone-600 dark:text-stone-300">
                    {categories.find((c) => c.id === prod.categoryId)?.name || prod.categoryId}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-stone-900 dark:text-stone-100 num-tabular">
                      {prod.onHandQtyBase - prod.reservedQtyBase} {prod.baseUnit.label}
                    </div>
                    <div className="text-[10px] text-stone-400 num-tabular">
                      Fisik: {prod.onHandQtyBase} • Ditahan: {prod.reservedQtyBase}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold num-tabular text-stone-700 dark:text-stone-300">
                    {formatRupiah(prod.costPerBaseUnit)} / {prod.baseUnit.label}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      {prod.saleOptions.map((opt) => (
                        <span
                          key={opt.id}
                          className="inline-block mr-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                        >
                          {opt.label}: {formatRupiah(opt.price)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/admin/produk/edit/${prod.id}`}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-emerald-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                        title="Edit Produk (Form Lengkap)"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(prod.id, prod.name)}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-red-600 hover:bg-stone-100 dark:hover:bg-stone-800"
                        title="Hapus Produk"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {shouldRenderModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !isModalClosing && setIsModalOpen(false)}
          className={`fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 ${
            isModalClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white dark:bg-stone-900 rounded-3xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200 dark:border-stone-800 space-y-5 text-xs wp-theme-surface ${
              isModalClosing ? 'wp-modal-exit' : 'wp-modal-enter'
            }`}
          >
            
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                {editingProduct ? 'Edit Data Produk Sembako' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="misal: Kopi Luwak White Koffie Original (20g)"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    Kategori *
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    Merek / Produsen
                  </label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="misal: Luwak White Koffie"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    Satuan Stok Dasar (Label) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.baseUnitLabel}
                    onChange={(e) => setFormData({ ...formData, baseUnitLabel: e.target.value, baseUnitCode: e.target.value.toLowerCase() })}
                    placeholder="misal: Sachet, Kg, Gram, Botol"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    Stok Fisik Awal (Base Units) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.onHandQtyBase}
                    onChange={(e) => setFormData({ ...formData, onHandQtyBase: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    Harga Modal per Satuan Dasar (HPP) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.costPerBaseUnit}
                    onChange={(e) => setFormData({ ...formData, costPerBaseUnit: Number(e.target.value) })}
                    placeholder="misal: 1400"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                    URL Foto Produk (Opsional)
                  </label>
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Multi Sale Options Config */}
              <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-stone-900 dark:text-stone-100">
                    Opsi Penjualan & Paket Grosir:
                  </label>
                  <button
                    type="button"
                    onClick={handleAddSaleOption}
                    className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Opsi / Paket</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {formData.saleOptions.map((opt, idx) => (
                    <div key={opt.id} className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-4">
                        <label className="text-[10px] text-stone-400 block">Label Opsi</label>
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => handleUpdateOption(idx, 'label', e.target.value)}
                          placeholder="misal: Paket 3 Sachet"
                          className="w-full px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-[10px] text-stone-400 block">Kuantitas Base</label>
                        <input
                          type="number"
                          value={opt.baseQty}
                          onChange={(e) => handleUpdateOption(idx, 'baseQty', Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-[10px] text-stone-400 block">Harga Jual (Rp)</label>
                        <input
                          type="number"
                          value={opt.price}
                          onChange={(e) => handleUpdateOption(idx, 'price', Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          className="p-1 text-red-500 hover:text-red-700 text-xs font-semibold"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 font-semibold wp-btn"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-xs wp-btn"
                >
                  Simpan Produk
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
