import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Package, 
  DollarSign, 
  Boxes, 
  Layers, 
  Sparkles, 
  Plus, 
  Trash2, 
  Check, 
  AlertCircle, 
  ArrowLeft, 
  Image as ImageIcon, 
  Eye,
  Star
} from 'lucide-react';
import { Product, SaleOption, Category } from '../../types';
import { storeService } from '../../services/storeService';
import { firebaseProductService } from '../../services/firebase';
import { formatRupiah } from '../../utils';
import { useToast } from '../../contexts/ToastContext';

interface ProductFormProps {
  initialProduct?: Product | null;
  isEditMode?: boolean;
}

const PRESET_IMAGES = [
  { label: 'Beras', url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80' },
  { label: 'Minyak Goreng', url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=80' },
  { label: 'Telur Ayam', url: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=600&auto=format&fit=crop&q=80' },
  { label: 'Gula Pasir', url: 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=600&auto=format&fit=crop&q=80' },
  { label: 'Indomie', url: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=600&auto=format&fit=crop&q=80' },
  { label: 'Kopi', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80' },
  { label: 'Bawang Merah', url: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=600&auto=format&fit=crop&q=80' },
  { label: 'Sabun Cuci', url: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&auto=format&fit=crop&q=80' },
];

export const ProductForm: React.FC<ProductFormProps> = ({
  initialProduct,
  isEditMode = false,
}) => {
  const navigate = useNavigate();
  const toast = useToast();
  const categories: Category[] = storeService.getCategories();

  // Form State
  const [name, setName] = useState(initialProduct?.name || '');
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId || (categories[0]?.id || 'sembako'));
  const [brand, setBrand] = useState(initialProduct?.brand || '');
  const [shortDescription, setShortDescription] = useState(initialProduct?.shortDescription || '');
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [imageUrl, setImageUrl] = useState(initialProduct?.imageUrls[0] || PRESET_IMAGES[0].url);
  const [isActive, setIsActive] = useState(initialProduct ? initialProduct.isActive : true);
  const [isFeatured, setIsFeatured] = useState(initialProduct?.isFeatured || false);

  // Satuan & Stok
  const [baseUnitCode, setBaseUnitCode] = useState(initialProduct?.baseUnit.code || 'pcs');
  const [baseUnitLabel, setBaseUnitLabel] = useState(initialProduct?.baseUnit.label || 'Pcs');
  const [baseUnitPrecision, setBaseUnitPrecision] = useState(initialProduct?.baseUnit.precision || 1);
  const [onHandQtyBase, setOnHandQtyBase] = useState(initialProduct?.onHandQtyBase ?? 20);
  const [reservedQtyBase] = useState(initialProduct?.reservedQtyBase ?? 0);

  // Harga & Modal
  const [costPerBaseUnit, setCostPerBaseUnit] = useState(initialProduct?.costPerBaseUnit ?? 5000);
  const [reorderThreshold, setReorderThreshold] = useState(initialProduct?.reorderThreshold ?? 15);
  const [defaultPrice, setDefaultPrice] = useState(
    initialProduct?.saleOptions[0]?.price ?? 6500
  );
  const [defaultOriginalPrice, setDefaultOriginalPrice] = useState<number | ''>(
    initialProduct?.saleOptions[0]?.originalPrice ?? ''
  );

  // Sale Options
  const [saleOptions, setSaleOptions] = useState<SaleOption[]>(
    initialProduct?.saleOptions && initialProduct.saleOptions.length > 0
      ? initialProduct.saleOptions
      : [
          {
            id: 'opt-1',
            label: '1 Satuan',
            baseQty: 1,
            price: 6500,
            isActive: true,
            sortOrder: 1,
          },
        ]
  );

  // Paket Hemat Feature Toggle & Config
  const hasExistingPackage = initialProduct?.saleOptions.some((o) => o.badge || o.baseQty > 1);
  const [enablePaketHemat, setEnablePaketHemat] = useState(hasExistingPackage || false);
  const [paketLabel, setPaketLabel] = useState('Paket Hemat');
  const [paketMultiplier, setPaketMultiplier] = useState(3);
  const [paketPrice, setPaketPrice] = useState(18000);
  const [paketNormalPrice, setPaketNormalPrice] = useState(19500);
  const [paketBadge, setPaketBadge] = useState('Hemat Rp1.500');

  // Inline Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync default sale option with default price inputs
  useEffect(() => {
    setSaleOptions((prev) => {
      const next = [...prev];
      if (next.length > 0) {
        next[0] = {
          ...next[0],
          label: next[0].label || `1 ${baseUnitLabel}`,
          baseQty: 1,
          price: Number(defaultPrice) || 0,
          originalPrice: defaultOriginalPrice ? Number(defaultOriginalPrice) : undefined,
        };
      }
      return next;
    });
  }, [defaultPrice, defaultOriginalPrice, baseUnitLabel]);

  // Handle Paket Hemat toggle update
  const handleTogglePaket = (enabled: boolean) => {
    setEnablePaketHemat(enabled);
    if (enabled) {
      const regularPriceForQty = defaultPrice * paketMultiplier;
      const suggestedPaketPrice = Math.round(regularPriceForQty * 0.9);
      const savings = regularPriceForQty - suggestedPaketPrice;
      setPaketNormalPrice(regularPriceForQty);
      setPaketPrice(suggestedPaketPrice);
      setPaketBadge(`Hemat ${formatRupiah(savings)}`);
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!name.trim()) {
      errs.name = 'Nama produk wajib diisi.';
    }
    if (!categoryId) {
      errs.categoryId = 'Kategori wajib dipilih.';
    }
    if (!imageUrl.trim()) {
      errs.imageUrl = 'URL gambar produk wajib diisi.';
    } else if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      errs.imageUrl = 'URL gambar harus diawali http:// atau https://';
    }

    if (costPerBaseUnit < 0) {
      errs.costPerBaseUnit = 'Harga modal tidak boleh negatif.';
    }
    if (defaultPrice < 0) {
      errs.defaultPrice = 'Harga jual tidak boleh negatif.';
    }
    if (onHandQtyBase < 0) {
      errs.onHandQtyBase = 'Stok tidak boleh bernilai negatif.';
    }

    if (enablePaketHemat) {
      if (paketMultiplier <= 1) {
        errs.paketMultiplier = 'Jumlah produk paket harus lebih dari 1.';
      }
      if (paketPrice <= 0) {
        errs.paketPrice = 'Harga paket harus lebih besar dari 0.';
      }
      if (paketNormalPrice > 0 && paketPrice >= paketNormalPrice) {
        errs.paketPrice = 'Harga paket promo harus lebih hemat dari harga normal.';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAddSaleOption = () => {
    const newId = `opt-${Date.now()}`;
    const nextSort = saleOptions.length + 1;
    setSaleOptions([
      ...saleOptions,
      {
        id: newId,
        label: `Pilihan Satuan ${nextSort}`,
        baseQty: nextSort,
        price: defaultPrice * nextSort,
        isActive: true,
        sortOrder: nextSort,
      },
    ]);
  };

  const handleRemoveOption = (index: number) => {
    if (saleOptions.length <= 1) return;
    setSaleOptions(saleOptions.filter((_, i) => i !== index));
  };

  const handleUpdateOption = (index: number, field: keyof SaleOption, val: any) => {
    setSaleOptions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Mohon periksa kembali formulir produk yang bertanda merah.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Assemble final saleOptions including paket hemat if enabled
      let finalSaleOptions = [...saleOptions];

      if (enablePaketHemat) {
        const paketOptId = `opt-paket-${Date.now()}`;
        // Remove existing paket if any
        finalSaleOptions = finalSaleOptions.filter((o) => !o.badge?.includes('Hemat') && o.id !== 'opt-paket-auto');
        finalSaleOptions.push({
          id: 'opt-paket-auto',
          label: `${paketLabel} (${paketMultiplier} ${baseUnitLabel})`,
          description: `Beli ${paketMultiplier} ${baseUnitLabel} lebih hemat`,
          baseQty: Number(paketMultiplier),
          price: Number(paketPrice),
          originalPrice: Number(paketNormalPrice),
          badge: paketBadge || 'Hemat Spesial',
          isActive: true,
          sortOrder: finalSaleOptions.length + 1,
        });
      }

      await firebaseProductService.saveProduct(
        {
          id: initialProduct?.id,
          name: name.trim(),
          categoryId,
          brand: brand.trim() || undefined,
          shortDescription: shortDescription.trim(),
          description: description.trim() || shortDescription.trim() || `${name.trim()} kualitas terjamin untuk kebutuhan dapur keluarga.`,
          imageUrls: [imageUrl.trim()],
          baseUnit: {
            code: baseUnitCode.trim().toLowerCase(),
            label: baseUnitLabel.trim(),
            precision: Number(baseUnitPrecision) || 1,
          },
          onHandQtyBase: Number(onHandQtyBase),
          costPerBaseUnit: Number(costPerBaseUnit),
          reorderThreshold: Number(reorderThreshold) || 15,
          isActive,
          isFeatured,
          isPromo: enablePaketHemat || !!defaultOriginalPrice,
          promoBadge: enablePaketHemat ? paketBadge : (defaultOriginalPrice ? 'Promo Murah' : undefined),
          saleOptions: finalSaleOptions,
        },
        isEditMode
      );

      // Sinkronkan juga cache lokal
      storeService.saveProduct({
        id: initialProduct?.id,
        name: name.trim(),
        categoryId,
        brand: brand.trim() || undefined,
        shortDescription: shortDescription.trim(),
        description: description.trim() || shortDescription.trim(),
        imageUrls: [imageUrl.trim()],
        baseUnit: {
          code: baseUnitCode.trim().toLowerCase(),
          label: baseUnitLabel.trim(),
          precision: Number(baseUnitPrecision) || 1,
        },
        onHandQtyBase: Number(onHandQtyBase),
        costPerBaseUnit: Number(costPerBaseUnit),
        reorderThreshold: Number(reorderThreshold) || 15,
        isActive,
        isFeatured,
        isPromo: enablePaketHemat || !!defaultOriginalPrice,
        promoBadge: enablePaketHemat ? paketBadge : (defaultOriginalPrice ? 'Promo Murah' : undefined),
        saleOptions: finalSaleOptions,
      });

      toast.success(
        isEditMode
          ? `Produk "${name}" berhasil diperbarui di Firestore.`
          : `Produk "${name}" berhasil ditambahkan ke katalog Firestore.`
      );

      navigate('/admin/produk');
    } catch (err: any) {
      toast.error(`Gagal menyimpan produk: ${err.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Real-time Selected Category Info
  const selectedCategoryObj = categories.find((c) => c.id === categoryId);

  // Calculate live preview data
  const previewAvailable = Number(onHandQtyBase) - Number(reservedQtyBase);
  const previewPrice = defaultPrice;
  const previewOriginalPrice = defaultOriginalPrice ? Number(defaultOriginalPrice) : undefined;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Title */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/produk')}
            className="p-2 rounded-xl bg-white dark:bg-[#15201d] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:text-emerald-700 hover:border-emerald-600 transition-colors"
            title="Kembali ke Katalog"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
              {isEditMode ? 'Edit Produk Sembako' : 'Tambah Produk Baru'}
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Kelola informasi komoditas, pilihan satuan harga, dan stok fisik warung.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/admin/produk')}
            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{isSubmitting ? 'Menyimpan...' : isEditMode ? 'Simpan Perubahan' : 'Terbitkan Produk'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: 4 FORM SECTIONS (7 Cols) */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Informasi Dasar */}
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                  1. Informasi Dasar Produk
                </h3>
                <p className="text-[11px] text-stone-400">
                  Nama sembako, kategori toko, dan foto komoditas
                </p>
              </div>
            </div>

            {/* Nama Produk */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                Nama Produk <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="misal: Beras Ramos Setra Pulen 5kg"
                className={`w-full px-3.5 py-2.5 rounded-xl border ${
                  errors.name ? 'border-red-500 bg-red-50/20' : 'border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50'
                } text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600 transition-colors`}
              />
              {errors.name && (
                <p className="text-[11px] text-red-500 font-semibold flex items-center gap-1 mt-0.5">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.name}</span>
                </p>
              )}
            </div>

            {/* Kategori & Brand Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Kategori Toko <span className="text-red-500">*</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Merek / Brand (Opsional)
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="misal: Bimoli, Gulaku, Sedaap"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600"
                />
              </div>
            </div>

            {/* Gambar Produk URL + Preset Picker */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                URL Gambar Produk <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className={`w-full pl-9 pr-3.5 py-2.5 rounded-xl border ${
                      errors.imageUrl ? 'border-red-500 bg-red-50/20' : 'border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50'
                    } text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600`}
                  />
                  <ImageIcon className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                </div>
              </div>
              {errors.imageUrl && (
                <p className="text-[11px] text-red-500 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.imageUrl}</span>
                </p>
              )}

              {/* Quick Pick Preset Images */}
              <div className="space-y-1 pt-1">
                <span className="text-[10px] text-stone-400 font-semibold block">
                  Pilih Cepat Foto Sembako Populer:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        imageUrl === preset.url
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-emerald-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Deskripsi */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                Deskripsi Singkat
              </label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="misal: Beras pulen wangi, kemasan karung higienis tanpa pemutih."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                Deskripsi Lengkap
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detail bahan, saran penyajian, atau keunggulan produk untuk pelanggan..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-emerald-600"
              />
            </div>

            {/* Status Aktif & Featured Toggle */}
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-emerald-700 rounded-md border-stone-300 focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                  Produk Aktif di Toko
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 text-emerald-700 rounded-md border-stone-300 focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                  Tandai Sebagai "Pilihan Warga"
                </span>
              </label>
            </div>
          </div>

          {/* Section 2: Satuan & Stok */}
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 flex items-center justify-center">
                <Boxes className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                  2. Satuan Dasar & Stok Fisik
                </h3>
                <p className="text-[11px] text-stone-400">
                  Pengaturan unit dasar acuan inventaris WarungPojok
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Kode Satuan (Base Unit Code)
                </label>
                <input
                  type="text"
                  value={baseUnitCode}
                  onChange={(e) => setBaseUnitCode(e.target.value)}
                  placeholder="pcs, kg, liter, sachet, karung"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Label Satuan
                </label>
                <input
                  type="text"
                  value={baseUnitLabel}
                  onChange={(e) => setBaseUnitLabel(e.target.value)}
                  placeholder="Pcs, Kg, Liter, Butir"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Ketelitian / Presisi
                </label>
                <select
                  value={baseUnitPrecision}
                  onChange={(e) => setBaseUnitPrecision(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs text-stone-900 dark:text-stone-100"
                >
                  <option value={1}>1 (Bilangan Bulat: Pcs, Butir)</option>
                  <option value={0.1}>0.1 (Timbangan Desimal: Kg, Liter)</option>
                </select>
              </div>
            </div>

            {/* Stok Fisik & Ditahan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Stok Fisik di Toko (onHandQtyBase) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={onHandQtyBase}
                  onChange={(e) => setOnHandQtyBase(Number(e.target.value))}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${
                    errors.onHandQtyBase ? 'border-red-500 bg-red-50/20' : 'border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50'
                  } text-xs font-black text-stone-900 dark:text-stone-100 num-tabular`}
                />
                {errors.onHandQtyBase && (
                  <p className="text-[11px] text-red-500">{errors.onHandQtyBase}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-500 dark:text-stone-400">
                  Stok Ditahan Pesanan (reservedQtyBase)
                </label>
                <div className="px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-900/60 text-xs font-bold text-stone-600 dark:text-stone-400 flex items-center justify-between num-tabular">
                  <span>{reservedQtyBase} {baseUnitLabel}</span>
                  <span className="text-[10px] text-stone-400">Terkunci checkout 15 menit</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/40 text-xs flex items-center justify-between">
              <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                Stok Tersedia untuk Pembeli (Available):
              </span>
              <span className="font-black text-emerald-800 dark:text-emerald-300 num-tabular text-sm">
                {previewAvailable} {baseUnitLabel}
              </span>
            </div>
          </div>

          {/* Section 3: Harga & Pilihan Jual */}
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                  3. Harga Modal (HPP) & Harga Jual
                </h3>
                <p className="text-[11px] text-stone-400">
                  HPP dasar modal dan variasi opsi satuan penjualan
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* HPP Modal */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Harga Modal Pokok (HPP) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={costPerBaseUnit}
                    onChange={(e) => setCostPerBaseUnit(Number(e.target.value))}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-black text-stone-900 dark:text-stone-100 num-tabular"
                  />
                </div>
                <p className="text-[10px] text-stone-400">Per 1 {baseUnitLabel}</p>
                {errors.costPerBaseUnit && (
                  <p className="text-[11px] text-red-500">{errors.costPerBaseUnit}</p>
                )}
              </div>

              {/* Harga Jual Dasar */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Harga Jual Satuan <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={defaultPrice}
                    onChange={(e) => setDefaultPrice(Number(e.target.value))}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-black text-stone-900 dark:text-stone-100 num-tabular"
                  />
                </div>
                <p className="text-[10px] text-stone-400">Harga eceran 1 {baseUnitLabel}</p>
                {errors.defaultPrice && (
                  <p className="text-[11px] text-red-500">{errors.defaultPrice}</p>
                )}
              </div>

              {/* Harga Coret / Normal jika Promo */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                  Harga Asli Coret (Promo)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-stone-400 font-bold">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={defaultOriginalPrice}
                    onChange={(e) => setDefaultOriginalPrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="Kosongkan jika bukan promo"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-bold text-stone-900 dark:text-stone-100 num-tabular"
                  />
                </div>
                <p className="text-[10px] text-stone-400">Harga sebelum diskon</p>
              </div>
            </div>

            {/* Margin Info Pill */}
            <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-2xl border border-stone-200 dark:border-stone-700 text-xs flex items-center justify-between">
              <span className="text-stone-500">Estimasi Margin Keuntungan Bersih:</span>
              <span className="font-black text-emerald-700 dark:text-emerald-400 num-tabular">
                {formatRupiah(defaultPrice - costPerBaseUnit)} ({defaultPrice > 0 ? (((defaultPrice - costPerBaseUnit) / defaultPrice) * 100).toFixed(1) : 0}%)
              </span>
            </div>

            {/* Multiple Sale Options Manager */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                  Daftar Pilihan Satuan / Kemasan Jual
                </span>
                <button
                  type="button"
                  onClick={handleAddSaleOption}
                  className="px-3 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Opsi Satuan</span>
                </button>
              </div>

              <div className="space-y-2">
                {saleOptions.map((opt, idx) => (
                  <div
                    key={opt.id}
                    className="p-3 bg-stone-50 dark:bg-stone-900/60 rounded-2xl border border-stone-200 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <div className="sm:col-span-4">
                      <label className="text-[10px] text-stone-400 block font-bold">Label Satuan</label>
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => handleUpdateOption(idx, 'label', e.target.value)}
                        placeholder="1 Sachet / 500g"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-semibold"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-[10px] text-stone-400 block font-bold">Pengali Unit (baseQty)</label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={opt.baseQty}
                        onChange={(e) => handleUpdateOption(idx, 'baseQty', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-bold num-tabular"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="text-[10px] text-stone-400 block font-bold">Harga Jual (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        value={opt.price}
                        onChange={(e) => handleUpdateOption(idx, 'price', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-bold num-tabular"
                      />
                    </div>

                    <div className="sm:col-span-1 text-right pt-4 sm:pt-0">
                      {saleOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          className="p-1.5 text-stone-400 hover:text-red-600 transition-colors"
                          title="Hapus opsi ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4: Paket Hemat */}
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                    4. Konfigurasi Paket Hemat
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    Promo bundling spesial (contoh: 1 sachet Rp2.000, paket 3 sachet Rp5.000)
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePaketHemat}
                  onChange={(e) => handleTogglePaket(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {enablePaketHemat && (
              <div className="space-y-4 pt-1 animate-fade-in">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                      Nama / Label Paket
                    </label>
                    <input
                      type="text"
                      value={paketLabel}
                      onChange={(e) => setPaketLabel(e.target.value)}
                      placeholder="misal: Paket Hemat 3 Sachet"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                      Jumlah Produk dalam Paket ({baseUnitLabel})
                    </label>
                    <input
                      type="number"
                      min="2"
                      value={paketMultiplier}
                      onChange={(e) => {
                        const m = Number(e.target.value);
                        setPaketMultiplier(m);
                        const reg = defaultPrice * m;
                        setPaketNormalPrice(reg);
                        const pPrice = Math.round(reg * 0.9);
                        setPaketPrice(pPrice);
                        setPaketBadge(`Hemat ${formatRupiah(reg - pPrice)}`);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-black num-tabular"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                      Harga Normal (Rp)
                    </label>
                    <input
                      type="number"
                      value={paketNormalPrice}
                      onChange={(e) => setPaketNormalPrice(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-bold num-tabular"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                      Harga Paket Promo (Rp)
                    </label>
                    <input
                      type="number"
                      value={paketPrice}
                      onChange={(e) => {
                        const p = Number(e.target.value);
                        setPaketPrice(p);
                        if (paketNormalPrice > p) {
                          setPaketBadge(`Hemat ${formatRupiah(paketNormalPrice - p)}`);
                        }
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border ${
                        errors.paketPrice ? 'border-red-500 bg-red-50/20' : 'border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50'
                      } text-xs font-black text-emerald-700 dark:text-emerald-400 num-tabular`}
                    />
                    {errors.paketPrice && (
                      <p className="text-[11px] text-red-500">{errors.paketPrice}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-800 dark:text-stone-200">
                      Badge Promo
                    </label>
                    <input
                      type="text"
                      value={paketBadge}
                      onChange={(e) => setPaketBadge(e.target.value)}
                      placeholder="Hemat Rp1.500"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/50 text-xs font-bold text-amber-700 dark:text-amber-400"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

        </form>

        {/* RIGHT COLUMN: LIVE PRODUCT PREVIEW (5 Cols) */}
        <div className="lg:col-span-5 sticky top-24 space-y-4">
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-700" />
                <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                  Live Product Preview
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Tampilan Sisi Pembeli
              </span>
            </div>

            <p className="text-[11px] text-stone-400">
              Kartu ini mencerminkan persis bagaimana produk akan terlihat oleh warga di katalog WarungPojok.
            </p>

            {/* LIVE CUSTOMER PRODUCT CARD */}
            <div className="max-w-[280px] sm:max-w-[320px] mx-auto bg-white dark:bg-[#15201d] rounded-2xl border border-stone-200/90 dark:border-stone-800 overflow-hidden shadow-sm flex flex-col justify-between">
              <div>
                {/* Image & Badges */}
                <div className="relative aspect-4/3 bg-stone-100 dark:bg-stone-800 overflow-hidden">
                  <img
                    src={imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&auto=format&fit=crop&q=80'}
                    alt={name || 'Preview Produk'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />

                  {/* Promo Badges */}
                  <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 z-10">
                    {enablePaketHemat && paketBadge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500 text-stone-900 shadow-xs">
                        {paketBadge}
                      </span>
                    )}
                    {isFeatured && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-600 text-white shadow-xs">
                        Pilihan Warga
                      </span>
                    )}
                  </div>

                  {previewAvailable <= 0 && (
                    <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center">
                      <span className="text-xs font-bold text-white bg-red-600 px-3 py-1 rounded-full uppercase tracking-wider">
                        Stok Habis
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                    <div className="flex items-center text-amber-500 font-semibold gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>5.0</span>
                    </div>
                    <span>•</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {selectedCategoryObj?.name || 'Sembako'}
                    </span>
                    {brand && (
                      <>
                        <span>•</span>
                        <span className="truncate max-w-[80px]">{brand}</span>
                      </>
                    )}
                  </div>

                  <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 line-clamp-2 leading-snug">
                    {name || 'Nama Produk Sembako'}
                  </h4>

                  <p className="text-[11px] text-stone-400 line-clamp-2">
                    {shortDescription || 'Deskripsi singkat komoditas sembako segar warung tetangga.'}
                  </p>

                  {/* Pricing Display */}
                  <div className="pt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-black text-stone-900 dark:text-stone-100 num-tabular">
                        {formatRupiah(previewPrice)}
                      </span>
                      {previewOriginalPrice && previewOriginalPrice > previewPrice && (
                        <span className="text-xs text-stone-400 line-through num-tabular">
                          {formatRupiah(previewOriginalPrice)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-stone-400">
                      per 1 {baseUnitLabel}
                    </span>
                  </div>

                  {/* Paket Hemat Pill Preview */}
                  {enablePaketHemat && (
                    <div className="p-2 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-800 dark:text-amber-300 font-bold flex items-center justify-between">
                      <span>{paketLabel} ({paketMultiplier} {baseUnitLabel})</span>
                      <span className="num-tabular text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(paketPrice)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button Mock */}
              <div className="p-4 pt-0">
                <button
                  type="button"
                  disabled={previewAvailable <= 0}
                  className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs hover:bg-emerald-800 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Keranjang</span>
                </button>
              </div>
            </div>

            {/* Quick Status Summary in Card */}
            <div className="space-y-1.5 text-xs text-stone-500 pt-2 border-t border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <span>Status Aktif:</span>
                <span className={`font-bold ${isActive ? 'text-emerald-600' : 'text-stone-400'}`}>
                  {isActive ? 'Aktif di Katalog' : 'Disembunyikan'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Stok Tersedia:</span>
                <span className="font-bold text-stone-800 dark:text-stone-200 num-tabular">
                  {previewAvailable} {baseUnitLabel}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Total Opsi Satuan:</span>
                <span className="font-bold text-stone-800 dark:text-stone-200">
                  {saleOptions.length + (enablePaketHemat ? 1 : 0)} Opsi
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
