import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  Filter, 
  RotateCcw, 
  SlidersHorizontal, 
  ChevronRight, 
  Check, 
  Grid3X3, 
  List, 
  ShieldCheck,
  Search,
  Coffee,
  Plus,
  X
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeleton';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import { formatRupiah } from '../../utils';
import { useCart } from '../../contexts/CartContext';

import { firebaseProductService, firebaseCategoryService } from '../../services/firebase';
import { Category, Product } from '../../types';

export const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();

  const activeCategorySlug = searchParams.get('kategori') || 'all';
  const searchQuery = searchParams.get('q') || '';

  const [categories, setCategories] = useState<Category[]>(() => storeService.getCategories());
  const [allProducts, setAllProducts] = useState<Product[]>(() => storeService.getProducts());
  const [loading, setLoading] = useState<boolean>(allProducts.length === 0);

  // Real-time Firestore sync
  useEffect(() => {
    let isMounted = true;
    const unsubCats = firebaseCategoryService.subscribeCategories(
      (cats) => {
        if (isMounted && cats.length > 0) setCategories(cats);
      },
      (err) => console.warn('[ProductsPage] Categories sync error:', err)
    );

    const unsubProds = firebaseProductService.subscribeProducts(
      (prods) => {
        if (isMounted) {
          if (prods.length > 0) setAllProducts(prods);
          setLoading(false);
        }
      },
      (err) => {
        console.warn('[ProductsPage] Products sync error:', err);
        if (isMounted) setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      unsubCats();
      unsubProds();
    };
  }, []);

  // Active Category Details
  const currentCategory = categories.find((c) => c.slug === activeCategorySlug);

  // Filter States
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(150000);
  const [onlyPromo, setOnlyPromo] = useState<boolean>(false);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [onlyPackages, setOnlyPackages] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { shouldRender: shouldRenderFilterDrawer, isClosing: isFilterClosing } = useAnimatedPresence(
    mobileFilterOpen,
    190
  );

  useEffect(() => {
    if (!mobileFilterOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFilterOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileFilterOpen]);

  // Available brands in the system
  const availableBrands = useMemo(() => {
    const brandsSet = new Set<string>();
    allProducts.forEach((p) => {
      if (p.brand) brandsSet.add(p.brand);
    });
    return Array.from(brandsSet);
  }, [allProducts]);

  // Brand selection toggle
  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const resetFilters = () => {
    setSelectedBrands([]);
    setMinPrice(0);
    setMaxPrice(150000);
    setOnlyPromo(false);
    setOnlyInStock(false);
    setOnlyPackages(false);
    setSortBy('featured');
    if (searchQuery) {
      setSearchParams({});
    }
  };

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return allProducts.filter((product) => {
      // 1. Category Filter
      if (activeCategorySlug !== 'all' && product.categoryId !== activeCategorySlug) {
        return false;
      }

      // 2. Search Filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = product.name.toLowerCase().includes(q);
        const matchesBrand = product.brand?.toLowerCase().includes(q);
        const matchesDesc = product.description.toLowerCase().includes(q);
        if (!matchesName && !matchesBrand && !matchesDesc) return false;
      }

      // 3. Brands Filter
      if (selectedBrands.length > 0 && (!product.brand || !selectedBrands.includes(product.brand))) {
        return false;
      }

      // 4. In Stock Filter
      const available = product.onHandQtyBase - product.reservedQtyBase;
      if (onlyInStock && available <= 0) {
        return false;
      }

      // 5. Promo Filter
      if (onlyPromo && !product.isPromo && !product.promoBadge) {
        return false;
      }

      // 6. Packages Filter
      if (onlyPackages && !product.saleOptions.some((opt) => opt.baseQty > 1)) {
        return false;
      }

      // 7. Price Range Filter
      const defaultPrice = product.saleOptions[0]?.price || 0;
      if (defaultPrice < minPrice || defaultPrice > maxPrice) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      const priceA = a.saleOptions[0]?.price || 0;
      const priceB = b.saleOptions[0]?.price || 0;

      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      if (sortBy === 'popular') return (b.soldCount || 0) - (a.soldCount || 0);
      return (b.rating || 0) - (a.rating || 0);
    });
  }, [allProducts, activeCategorySlug, searchQuery, selectedBrands, onlyInStock, onlyPromo, onlyPackages, minPrice, maxPrice, sortBy]);

  // Cross-sell items matching the bottom of category-page_f0ad437d.png
  const snackCrossSells = allProducts.filter((p) => 
    p.id === 'prod-biskuit-roma-kelapa' || 
    p.id === 'prod-khong-guan-mini' || 
    p.id === 'prod-wafer-tango-cokelat'
  );

  return (
    <div className="space-y-6 pb-12">
      
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/produk" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Kategori
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          {currentCategory ? currentCategory.name : searchQuery ? `Pencarian: "${searchQuery}"` : 'Semua Produk Sembako'}
        </span>
      </nav>

      {/* Category Hero Banner (as in screenshot) */}
      <div className="bg-emerald-50/70 dark:bg-emerald-950/40 rounded-3xl p-6 sm:p-8 border border-emerald-200/80 dark:border-emerald-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 wp-theme-surface">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
                  {currentCategory ? currentCategory.name : searchQuery ? `Hasil Pencarian` : 'Katalog Sembako Warung'}
                </h1>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-700 text-white">
                  {filteredProducts.length} produk
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 mt-1">
                {currentCategory?.description || 'Teman santai pagi sampai malam, kebutuhan pokok dapur terlengkap dengan kualitas terjamin dan harga bersahabat.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200 bg-white/80 dark:bg-stone-900/80 px-4 py-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-800 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>100% Produk Asli Warung • Masa Kadaluarsa Masih Panjang</span>
        </div>
      </div>

      {/* Subcategory Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          type="button"
          onClick={() => {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete('kategori');
            setSearchParams(nextParams);
          }}
          className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 wp-btn ${
            activeCategorySlug === 'all'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-700'
          }`}
        >
          Semua
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              const nextParams = new URLSearchParams(searchParams);
              nextParams.set('kategori', cat.slug);
              setSearchParams(nextParams);
            }}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 wp-btn ${
              activeCategorySlug === cat.slug
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-700'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Main Layout: Filter Sidebar (Desktop) + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Mobile Filter Trigger Button */}
        <div className="lg:hidden flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-semibold flex items-center justify-center gap-2 text-stone-800 dark:text-stone-200 wp-btn"
          >
            <Filter className="w-4 h-4 text-emerald-600" />
            <span>Filter Produk</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="py-2.5 px-3 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-200 focus:outline-none"
          >
            <option value="featured">Terlaris (Default)</option>
            <option value="popular">Paling Populer</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>
        </div>

        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block bg-white dark:bg-[#15201d] rounded-2xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-6 sticky top-24 wp-theme-surface">
          
          <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
              <span>Filter Produk</span>
            </h3>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-stone-500 hover:text-emerald-700 dark:hover:text-emerald-400 font-medium flex items-center gap-1 wp-btn"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Merek Terlaris */}
          <div>
            <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider mb-2.5">
              Merek Pilihan
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {availableBrands.map((brand) => (
                <label
                  key={brand}
                  className="flex items-center justify-between text-xs text-stone-700 dark:text-stone-300 py-1 cursor-pointer hover:text-emerald-700"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => toggleBrand(brand)}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                    />
                    <span>{brand}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Rentang Harga */}
          <div>
            <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider mb-2.5">
              Rentang Harga (Rp)
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(Number(e.target.value))}
                placeholder="Min"
                className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 text-xs"
              />
              <span className="text-stone-400">-</span>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                placeholder="Maks"
                className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 text-xs"
              />
            </div>
          </div>

          {/* Penawaran Spesial */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider mb-2.5">
              Penawaran Spesial
            </h4>
            <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPromo}
                onChange={(e) => setOnlyPromo(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
              />
              <span>Hanya Promo Diskon</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPackages}
                onChange={(e) => setOnlyPackages(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
              />
              <span>Paket Hemat Tersedia</span>
            </label>
          </div>

          {/* Stok Tersedia Saja */}
          <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
            <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
              Stok Tersedia Saja
            </span>
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs wp-btn"
          >
            Reset Semua Filter
          </button>

        </aside>

        {/* Product Grid Area */}
        <main className="lg:col-span-3 space-y-4">
          
          {/* Header Bar: Count, Sort, and View Mode */}
          <div className="hidden lg:flex items-center justify-between bg-white dark:bg-[#15201d] px-4 py-2.5 rounded-2xl border border-stone-200/90 dark:border-stone-800 text-xs wp-theme-surface">
            <span className="text-stone-600 dark:text-stone-400 font-medium">
              Menampilkan <strong className="text-stone-900 dark:text-stone-100">{filteredProducts.length}</strong> produk sembako
            </span>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-stone-500">Urutkan:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent font-semibold text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
                >
                  <option value="featured">Terlaris (Default)</option>
                  <option value="popular">Paling Populer</option>
                  <option value="price_asc">Harga Terendah</option>
                  <option value="price_desc">Harga Tertinggi</option>
                </select>
              </div>

              <div className="flex items-center gap-1 border-l border-stone-200 dark:border-stone-700 pl-3">
                <button
                  type="button"
                  aria-label="Tampilan grid"
                  onClick={() => setViewMode('grid')}
                  className={`p-1 rounded wp-btn ${viewMode === 'grid' ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950' : 'text-stone-400'}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Tampilan daftar"
                  onClick={() => setViewMode('list')}
                  className={`p-1 rounded wp-btn ${viewMode === 'list' ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950' : 'text-stone-400'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Product Items */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#15201d] rounded-2xl p-12 text-center border border-stone-200/80 dark:border-stone-800 wp-theme-surface wp-fade-in">
              <Search className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                Tidak ada produk yang cocok
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-sm mx-auto">
                Coba ubah kata kunci pencarian atau sesuaikan pengaturan filter harga dan merek Anda.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 wp-btn"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

        </main>

      </div>

      {/* Cross-Sell Strip at Bottom: "Teman Pas untuk Secangkir Kopi / Bumbu Dapur" */}
      <section className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 wp-theme-surface">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-stone-900 dark:text-stone-100 tracking-tight">
              Teman Pas untuk Secangkir Kopi & Dapur
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Rekomendasi camilan & biskuit renyah favorit warga sekitar.
            </p>
          </div>
          <Link to="/kategori/mie-instan" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            Lihat Semua Camilan →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {snackCrossSells.map((snack) => (
            <div key={snack.id} className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-700/70 wp-theme-surface">
              <div className="flex items-center gap-3">
                <img
                  src={snack.imageUrls[0]}
                  alt={snack.name}
                  className="w-12 h-12 rounded-xl object-cover bg-white"
                />
                <div>
                  <h4 className="font-semibold text-xs text-stone-900 dark:text-stone-100 line-clamp-1">
                    {snack.name}
                  </h4>
                  <p className="text-[11px] font-bold text-stone-900 dark:text-stone-200 mt-0.5 num-tabular">
                    {formatRupiah(snack.saleOptions[0]?.price || 0)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Tambah cepat ${snack.name}`}
                onClick={() => addToCart(snack, snack.saleOptions[0], 1)}
                className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center hover:bg-emerald-800 shadow-xs wp-btn"
                title="Tambah Cepat"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Mobile Filter Drawer (Bottom Sheet) */}
      {shouldRenderFilterDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter produk"
          onClick={() => setMobileFilterOpen(false)}
          className={`fixed inset-0 z-50 lg:hidden bg-black/55 backdrop-blur-xs flex items-end ${
            isFilterClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[85vh] overflow-y-auto bg-white dark:bg-[#15201d] rounded-t-3xl border-t border-stone-200 dark:border-stone-800 p-5 space-y-5 shadow-2xl wp-theme-surface ${
              isFilterClosing ? 'wp-sheet-exit' : 'wp-sheet-enter'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
                <span>Filter Produk</span>
              </h3>
              <button
                type="button"
                aria-label="Tutup filter produk"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 wp-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {availableBrands.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider mb-2.5">
                  Merek Pilihan
                </h4>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {availableBrands.map((brand) => (
                    <label
                      key={brand}
                      className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 py-1 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => toggleBrand(brand)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                      />
                      <span className="truncate">{brand}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider mb-2.5">
                Rentang Harga (Rp)
              </h4>
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(Number(e.target.value))}
                  placeholder="Min"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 text-xs"
                />
                <span className="text-stone-400">-</span>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  placeholder="Maks"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                Penawaran & Ketersediaan
              </h4>
              <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyPromo}
                  onChange={(e) => setOnlyPromo(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Hanya Promo Diskon</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyPackages}
                  onChange={(e) => setOnlyPackages(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Paket Hemat Tersedia</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Stok Tersedia Saja</span>
              </label>
            </div>

            <div className="flex items-center gap-2.5 pt-2 border-t border-stone-100 dark:border-stone-800">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 wp-btn"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs wp-btn"
              >
                Lihat {filteredProducts.length} Produk
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
